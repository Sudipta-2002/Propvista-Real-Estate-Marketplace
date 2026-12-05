const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

const ALL_ROLES = [
  'Super Admin',
  'Admin',
  'Individual Owner',
  'Individual Agent',
  'Agency',
  'Channel Partner',
  'Builder',
  'Buyer',
];

const SELLER_ROLES = [
  'Individual Owner',
  'Individual Agent',
  'Agency',
  'Channel Partner',
  'Builder',
];

const AUTO_APPROVED_ROLES = ['Super Admin', 'Admin', 'Buyer'];

const userSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Name is required'],
      trim: true,
      minlength: [2, 'Name must be at least 2 characters'],
      maxlength: [80, 'Name cannot exceed 80 characters'],
    },
    email: {
      type: String,
      required: [true, 'Email is required'],
      unique: true,
      lowercase: true,
      trim: true,
      match: [/^\S+@\S+\.\S+$/, 'Please enter a valid email address'],
    },
    password: {
      type: String,
      required: [true, 'Password is required'],
      minlength: [6, 'Password must be at least 6 characters'],
      select: false,
    },
    phone: {
      type: String,
      required: [true, 'Phone number is required'],
      trim: true,
    },
    role: {
      type: String,
      enum: ALL_ROLES,
      required: [true, 'Role is required'],
      default: 'Buyer',
    },
    approvalStatus: {
      type: String,
      enum: ['Pending', 'Approved', 'Rejected'],
      default: function () {
        return AUTO_APPROVED_ROLES.includes(this.role) ? 'Approved' : 'Pending';
      },
    },
    agencyId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
    agencyCode: {
      type: String,
      trim: true,
      uppercase: true,
      default: '',
    },
    agentId: {
      type: String,
      trim: true,
      uppercase: true,
      default: '',
    },
    partnerCode: {
      type: String,
      trim: true,
      uppercase: true,
      unique: true,
      sparse: true,
    },
    companyName: {
      type: String,
      trim: true,
      default: '',
    },
    profilePicture: {
      type: String,
      trim: true,
      default: '',
      validate: {
        validator: function (val) {
          if (!val) return true;
          return /^https?:\/\/.+/.test(val);
        },
        message: 'Profile picture must be a valid HTTP/HTTPS URL (no base64)',
      },
    },
    designation: {
      type: String,
      trim: true,
      maxlength: 100,
      default: '',
    },
    bio: {
      type: String,
      trim: true,
      maxlength: 500,
      default: '',
    },
    experienceYears: {
      type: Number,
      min: 0,
      max: 60,
      default: 0,
    },
    reraNumber: {
      type: String,
      trim: true,
      maxlength: 60,
      default: '',
    },
    city: {
      type: String,
      trim: true,
      maxlength: 80,
      default: '',
    },
    address: {
      type: String,
      trim: true,
      maxlength: 200,
      default: '',
    },
    website: {
      type: String,
      trim: true,
      maxlength: 200,
      default: '',
    },
    languages: {
      type: [String],
      default: [],
    },
    rejectionReason: {
      type: String,
      trim: true,
      default: '',
    },
    isBlocked: {
      type: Boolean,
      default: false,
    },
    blockedAt: {
      type: Date,
      default: null,
    },
    isSuspended: {
      type: Boolean,
      default: false,
    },
    suspendedAt: {
      type: Date,
      default: null,
    },
  },
  {
    timestamps: true,
  }
);

const extractLast10Digits = (raw = '') => {
  const digits = String(raw).replace(/\D/g, '');
  return digits.length >= 10 ? digits.slice(-10) : digits;
};

const buildFlexiblePhoneRegex = (digits10) =>
  new RegExp(`${digits10.split('').join('[\\s-]*')}$`);

userSchema.statics.findDuplicateContact = async function ({
  email,
  phone,
  excludeId = null,
}) {
  const conditions = [];
  const normalizedEmail = email ? String(email).toLowerCase().trim() : '';
  const digits10 = phone ? extractLast10Digits(phone) : '';

  if (normalizedEmail) {
    conditions.push({ email: normalizedEmail });
  }
  if (digits10.length === 10) {
    conditions.push({ phone: String(phone).trim() });
    conditions.push({ phone: digits10 });
    conditions.push({ phone: buildFlexiblePhoneRegex(digits10) });
  } else if (phone) {
    conditions.push({ phone: String(phone).trim() });
  }

  if (conditions.length === 0) return null;

  const query = { $or: conditions };
  if (excludeId) query._id = { $ne: excludeId };

  const existing = await this.findOne(query).select('email phone');
  if (!existing) return null;

  const emailConflict = normalizedEmail && existing.email === normalizedEmail;
  const phoneConflict =
    digits10.length === 10 && extractLast10Digits(existing.phone) === digits10;

  return {
    existing,
    conflictField: emailConflict
      ? 'email address'
      : phoneConflict
        ? 'phone number'
        : 'contact',
  };
};

userSchema.statics.generateUniquePartnerCode = async function () {
  for (let attempt = 0; attempt < 25; attempt++) {
    const digits = Math.floor(1000 + Math.random() * 9000);
    const code = `CP-PV-${digits}`;
    // eslint-disable-next-line no-await-in-loop
    const exists = await this.exists({ partnerCode: code });
    if (!exists) return code;
  }
  return `CP-PV-${Date.now().toString().slice(-4)}`;
};

userSchema.statics.resolveReferralPartner = async function (partnerCode, requesterId = null) {
  if (!partnerCode || !String(partnerCode).trim()) return null;
  const normalized = String(partnerCode).trim().toUpperCase();
  const partner = await this.findOne({
    partnerCode: normalized,
    role: 'Channel Partner',
    approvalStatus: 'Approved',
    isBlocked: { $ne: true },
  }).select('_id partnerCode name');

  if (!partner) return null;
  if (requesterId && partner._id.toString() === requesterId.toString()) return null;

  return {
    channelPartnerId: partner._id,
    partnerCode: partner.partnerCode,
  };
};

userSchema.pre('save', async function (next) {
  if (this.isNew || this.isModified('email') || this.isModified('phone')) {
    const dup = await this.constructor.findDuplicateContact({
      email: this.isNew || this.isModified('email') ? this.email : undefined,
      phone: this.isNew || this.isModified('phone') ? this.phone : undefined,
      excludeId: this._id,
    });
    if (dup) {
      const err = new Error(`An account with this ${dup.conflictField} already exists`);
      err.statusCode = 409;
      return next(err);
    }
  }

  if (!this.isModified('password')) return next();
  const salt = await bcrypt.genSalt(10);
  this.password = await bcrypt.hash(this.password, salt);
  next();
});

userSchema.methods.matchPassword = async function (enteredPassword) {
  return bcrypt.compare(enteredPassword, this.password);
};

userSchema.index({ role: 1, approvalStatus: 1, createdAt: -1 });
userSchema.index({ agencyId: 1, role: 1, createdAt: -1 });

module.exports = {
  User: mongoose.model('User', userSchema),
  ALL_ROLES,
  SELLER_ROLES,
  AUTO_APPROVED_ROLES,
};
