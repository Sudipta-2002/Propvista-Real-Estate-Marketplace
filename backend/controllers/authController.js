const jwt = require('jsonwebtoken');
const { User, SELLER_ROLES } = require('../models/User');
const {
  CLOUDINARY_PROFILES_FOLDER,
  uploadBufferToCloudinary,
} = require('../config/cloudinary');
const { emitRealtimeEvent } = require('../utils/realtimeHub');

const generateToken = (user) => {
  return jwt.sign(
    { id: user._id, role: user.role },
    process.env.JWT_SECRET,
    { expiresIn: process.env.JWT_EXPIRES_IN || '7d' }
  );
};

const PUBLIC_REGISTER_ROLES = ['Buyer', ...SELLER_ROLES];

const sanitizeUser = (user) => ({
  _id: user._id,
  name: user.name,
  email: user.email,
  phone: user.phone,
  role: user.role,
  approvalStatus: user.approvalStatus,
  isBlocked: Boolean(user.isBlocked),
  isSuspended: Boolean(user.isSuspended),
  rejectionReason: user.rejectionReason || '',
  agencyId: user.agencyId || null,
  agencyCode: user.agencyCode || '',
  agentId: user.agentId || '',
  partnerCode: user.partnerCode || '',
  companyName: user.companyName || '',
  profilePicture: user.profilePicture || '',
  designation: user.designation || '',
  bio: user.bio || '',
  experienceYears: user.experienceYears || 0,
  reraNumber: user.reraNumber || '',
  city: user.city || '',
  address: user.address || '',
  website: user.website || '',
  languages: user.languages || [],
  createdAt: user.createdAt,
});

const buildDefaultAgencyCode = (userDoc) => {
  const source = (userDoc.companyName || userDoc.name || 'PV').replace(/[^a-zA-Z]/g, '').toUpperCase();
  const prefix = (source.slice(0, 3) || 'AGY').padEnd(3, 'X');
  const suffix = userDoc._id.toString().slice(-4).toUpperCase();
  return `AG-${prefix}-${suffix}`;
};

const syncAgencyCodeIfNeeded = async (user) => {
  if (!user) return;
  if (user.role === 'Agency' && !user.agencyCode) {
    user.agencyCode = buildDefaultAgencyCode(user);
    await user.save();
  } else if (user.role === 'Channel Partner' && user.approvalStatus === 'Approved' && !user.partnerCode) {
    user.partnerCode = await User.generateUniquePartnerCode();
    await user.save();
  } else if (user.role === 'Individual Agent' && user.agencyId) {
    const parentAgency =
      typeof user.agencyId === 'object' && user.agencyId.agencyCode !== undefined
        ? user.agencyId
        : await User.findById(user.agencyId);
    let changed = false;
    if (parentAgency) {
      let baseCode = parentAgency.agencyCode;
      if (!baseCode) {
        baseCode = buildDefaultAgencyCode(parentAgency);
        await User.findByIdAndUpdate(parentAgency._id, { agencyCode: baseCode });
      }
      if (user.agencyCode !== baseCode) {
        user.agencyCode = baseCode;
        changed = true;
      }
    }
    if (!user.agentId) {
      user.agentId = `AGT-${user._id.toString().slice(-4).toUpperCase()}`;
      changed = true;
    }
    if (changed) await user.save();
  }
};

const extractLast10Digits = (raw = '') => {
  const digits = String(raw).replace(/\D/g, '');
  return digits.length >= 10 ? digits.slice(-10) : digits;
};

const buildFlexiblePhoneRegex = (digits10) =>
  new RegExp(`${digits10.split('').join('[\\s-]*')}$`);

/**
 * @desc    Register a new user (Buyer or Seller role) with strict field validation
 * @route   POST /api/auth/register
 * @access  Public
 */
const register = async (req, res, next) => {
  try {
    const { name, email, password, phone, role, agencyCode, companyName } = req.body;

    if (!name || !email || !password || !phone || !role) {
      return res.status(400).json({
        success: false,
        message: 'Name, email, phone number, password, and role are all mandatory',
      });
    }

    const trimmedName = String(name).trim();
    if (trimmedName.length < 2) {
      return res.status(400).json({
        success: false,
        message: 'Full name must be at least 2 characters',
      });
    }

    const trimmedEmail = String(email).toLowerCase().trim();
    if (!/^\S+@\S+\.\S+$/.test(trimmedEmail)) {
      return res.status(400).json({
        success: false,
        message: 'Please enter a valid email address',
      });
    }

    const cleanPhone = String(phone).trim();
    if (!/^\d{10}$/.test(cleanPhone)) {
      return res.status(400).json({
        success: false,
        message: 'Phone number must be exactly 10 digits',
      });
    }

    if (String(password).length < 6) {
      return res.status(400).json({
        success: false,
        message: 'Password must be at least 6 characters',
      });
    }

    if (!PUBLIC_REGISTER_ROLES.includes(role)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid registration role selected',
      });
    }

    const duplicate = await User.findDuplicateContact({
      email: trimmedEmail,
      phone: cleanPhone,
    });

    if (duplicate) {
      return res.status(409).json({
        success: false,
        message: `An account with this ${duplicate.conflictField} already exists`,
      });
    }

    let normalizedAgencyCode = '';
    if (role === 'Agency') {
      normalizedAgencyCode = agencyCode ? String(agencyCode).trim().toUpperCase() : '';
      if (!normalizedAgencyCode || normalizedAgencyCode.length < 3) {
        return res.status(400).json({
          success: false,
          message: 'Agency Code (min 3 characters) is required when creating an Agency account',
        });
      }
      const existingAgencyCode = await User.findOne({
        role: 'Agency',
        agencyCode: normalizedAgencyCode,
      });
      if (existingAgencyCode) {
        return res.status(409).json({
          success: false,
          message: 'This Agency Code is already registered by another agency',
        });
      }
    }

    const isSeller = SELLER_ROLES.includes(role);
    const user = await User.create({
      name: trimmedName,
      email: trimmedEmail,
      password,
      phone: cleanPhone,
      role,
      agencyCode: normalizedAgencyCode,
      companyName: companyName ? String(companyName).trim() : '',
      approvalStatus: isSeller ? 'Pending' : 'Approved',
    });

    const token = generateToken(user);

    emitRealtimeEvent({
      type: 'user:registered',
      payload: {
        userId: user._id,
        role: user.role,
        approvalStatus: user.approvalStatus,
        isSeller,
      },
      audiences: ['admins', 'superadmin'],
    });

    res.status(201).json({
      success: true,
      message: isSeller
        ? 'Registration successful! Your seller account is pending Admin approval before you can publish listings.'
        : 'Registration successful! Welcome to the Real Estate Marketplace.',
      token,
      user: sanitizeUser(user),
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Authenticate user by Email OR 10-digit Phone Number and return JWT
 * @route   POST /api/auth/login
 * @access  Public
 */
const login = async (req, res, next) => {
  try {
    const rawIdentifier = req.body.identifier ?? req.body.email ?? req.body.phone;
    const { password } = req.body;

    if (!rawIdentifier || !password) {
      return res.status(400).json({
        success: false,
        message: 'Email or phone number and password are required',
      });
    }

    const identifier = String(rawIdentifier).trim();
    let query;

    if (identifier.includes('@')) {
      query = { email: identifier.toLowerCase() };
    } else {
      const digits10 = extractLast10Digits(identifier);
      if (digits10.length !== 10) {
        return res.status(400).json({
          success: false,
          message: 'Please enter a valid email address or 10-digit phone number',
        });
      }
      query = {
        $or: [
          { phone: identifier },
          { phone: digits10 },
          { phone: buildFlexiblePhoneRegex(digits10) },
        ],
      };
    }

    const candidates = await User.find(query)
      .select('+password')
      .populate('agencyId', 'name companyName email agencyCode');

    if (candidates.length === 0) {
      return res.status(401).json({
        success: false,
        message: 'Invalid credentials: account not found',
      });
    }

const getAccountRestriction = (user) => {
  if (user.isSuspended) {
    return {
      code: 'ACCOUNT_SUSPENDED',
      message: 'Your account has been suspended by Super Admin.',
    };
  }
  if (user.isBlocked) {
    return {
      code: 'ACCOUNT_BLOCKED',
      message: 'Account Not Access: Your sub-agent account has been blocked by your agency.',
    };
  }
  return null;
};

    let user = null;
    if (candidates.length === 1) {
      const restriction = getAccountRestriction(candidates[0]);
      if (restriction) {
        return res.status(403).json({
          success: false,
          code: restriction.code,
          message: restriction.message,
        });
      }
      const isMatch = await candidates[0].matchPassword(password);
      if (!isMatch) {
        return res.status(401).json({
          success: false,
          message: 'Invalid password',
        });
      }
      user = candidates[0];
    } else {
      // Handle any legacy duplicate phone numbers cleanly by matching against password
      const matched = [];
      for (const candidate of candidates) {
        // eslint-disable-next-line no-await-in-loop
        if (await candidate.matchPassword(password)) {
          matched.push(candidate);
        }
      }
      if (matched.length === 0) {
        return res.status(401).json({
          success: false,
          message: 'Invalid password',
        });
      }
      if (matched.length > 1) {
        return res.status(409).json({
          success: false,
          message:
            'Multiple accounts share this phone number. Please sign in using your email address.',
        });
      }
      const restriction = getAccountRestriction(matched[0]);
      if (restriction) {
        return res.status(403).json({
          success: false,
          code: restriction.code,
          message: restriction.message,
        });
      }
      user = matched[0];
    }

    await syncAgencyCodeIfNeeded(user);

    const token = generateToken(user);

    res.json({
      success: true,
      message: 'Login successful',
      token,
      user: sanitizeUser(user),
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Get current authenticated user profile
 * @route   GET /api/auth/me
 * @access  Private
 */
const getMe = async (req, res, next) => {
  try {
    const user = await User.findById(req.user._id).populate(
      'agencyId',
      'name companyName email agencyCode'
    );
    await syncAgencyCodeIfNeeded(user);
    res.json({
      success: true,
      user: sanitizeUser(user),
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Update authenticated user profile (Email and Phone remain strictly read-only)
 * @route   PUT /api/auth/profile
 * @access  Private
 */
const updateProfile = async (req, res, next) => {
  try {
    const user = await User.findById(req.user._id).populate(
      'agencyId',
      'name companyName email agencyCode'
    );
    if (!user) {
      return res.status(404).json({ success: false, message: 'User not found' });
    }

    const {
      name,
      companyName,
      designation,
      bio,
      experienceYears,
      reraNumber,
      city,
      address,
      website,
      languages,
    } = req.body;

    if (name !== undefined) {
      const trimmed = String(name).trim();
      if (trimmed.length < 2) {
        return res.status(400).json({
          success: false,
          message: 'Name must be at least 2 characters',
        });
      }
      user.name = trimmed;
    }

    if (req.file) {
      const imageUrl = await uploadBufferToCloudinary(
        req.file.buffer,
        `profile_${user._id}`,
        CLOUDINARY_PROFILES_FOLDER
      );
      user.profilePicture = imageUrl;
    }

    if (companyName !== undefined) user.companyName = String(companyName).trim();
    if (designation !== undefined) user.designation = String(designation).trim();
    if (bio !== undefined) user.bio = String(bio).trim();
    if (experienceYears !== undefined && experienceYears !== '') {
      const yrs = Number(experienceYears);
      if (Number.isNaN(yrs) || yrs < 0 || yrs > 60) {
        return res.status(400).json({
          success: false,
          message: 'Experience years must be between 0 and 60',
        });
      }
      user.experienceYears = yrs;
    }
    if (reraNumber !== undefined) user.reraNumber = String(reraNumber).trim();
    if (city !== undefined) user.city = String(city).trim();
    if (address !== undefined) user.address = String(address).trim();
    if (website !== undefined) user.website = String(website).trim();

    if (languages !== undefined) {
      if (Array.isArray(languages)) {
        user.languages = languages.map((l) => String(l).trim()).filter(Boolean);
      } else if (typeof languages === 'string') {
        try {
          const parsed = JSON.parse(languages);
          user.languages = Array.isArray(parsed)
            ? parsed.map((l) => String(l).trim()).filter(Boolean)
            : [];
        } catch {
          user.languages = languages
            .split(',')
            .map((l) => l.trim())
            .filter(Boolean);
        }
      }
    }

    // Notice: email, phone, role, and approvalStatus are intentionally immutable here
    await user.save();

    emitRealtimeEvent({
      type: 'profile:updated',
      payload: { userId: user._id, actorId: user._id },
      audiences: ['public', 'admins', `user:${user._id}`],
    });

    res.json({
      success: true,
      message: 'Profile updated successfully!',
      user: sanitizeUser(user),
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Step 1 of Forgot Password: Verify Email + Registered Phone Number
 * @route   POST /api/auth/forgot-password/verify
 * @access  Public
 */
const verifyForgotPassword = async (req, res, next) => {
  try {
    const { email, phone } = req.body;

    if (!email || !phone) {
      return res.status(400).json({
        success: false,
        message: 'Both registered email address and phone number are required',
      });
    }

    const trimmedEmail = String(email).toLowerCase().trim();
    const digits10 = extractLast10Digits(phone);

    if (!/^\S+@\S+\.\S+$/.test(trimmedEmail) || digits10.length !== 10) {
      return res.status(400).json({
        success: false,
        message: 'Please provide a valid email address and 10-digit phone number',
      });
    }

    const user = await User.findOne({ email: trimmedEmail });
    if (!user || extractLast10Digits(user.phone) !== digits10) {
      return res.status(404).json({
        success: false,
        message: 'No account found matching both this email and phone number',
      });
    }

    const resetToken = jwt.sign(
      { id: user._id, purpose: 'password_reset' },
      process.env.JWT_SECRET,
      { expiresIn: '10m' }
    );

    res.json({
      success: true,
      message: 'Account verified! You can now set a new password.',
      resetToken,
      userName: user.name,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Step 2 of Forgot Password: Save new hashed password to MongoDB
 * @route   POST /api/auth/forgot-password/reset
 * @access  Public (Requires verified resetToken)
 */
const resetPassword = async (req, res, next) => {
  try {
    const { resetToken, newPassword } = req.body;

    if (!resetToken || !newPassword) {
      return res.status(400).json({
        success: false,
        message: 'Reset token and new password are required',
      });
    }

    if (String(newPassword).length < 6) {
      return res.status(400).json({
        success: false,
        message: 'New password must be at least 6 characters',
      });
    }

    let decoded;
    try {
      decoded = jwt.verify(resetToken, process.env.JWT_SECRET);
    } catch {
      return res.status(401).json({
        success: false,
        message: 'Reset session expired or invalid. Please verify your details again.',
      });
    }

    if (decoded.purpose !== 'password_reset') {
      return res.status(401).json({
        success: false,
        message: 'Invalid reset token',
      });
    }

    const user = await User.findById(decoded.id).select('+password');
    if (!user) {
      return res.status(404).json({ success: false, message: 'User account not found' });
    }

    user.password = newPassword;
    await user.save();

    res.json({
      success: true,
      message: 'Password reset successfully! You can now sign in with your new password.',
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  register,
  login,
  getMe,
  updateProfile,
  verifyForgotPassword,
  resetPassword,
};
