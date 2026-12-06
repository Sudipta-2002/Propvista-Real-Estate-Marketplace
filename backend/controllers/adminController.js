const { User, ALL_ROLES, SELLER_ROLES } = require('../models/User');
const { Property } = require('../models/Property');
const { Lead } = require('../models/Lead');
const { SiteVisit } = require('../models/SiteVisit');
const { emitRealtimeEvent, buildUserAudiences, extractUserIds } = require('../utils/realtimeHub');

/**
 * @desc    List sellers filtered by approvalStatus (defaults to all sellers, or Pending)
 * @route   GET /api/admin/sellers
 * @access  Private (Admin, Super Admin)
 */
const getSellers = async (req, res, next) => {
  try {
    const { status } = req.query;
    const filter = { role: { $in: SELLER_ROLES } };
    if (status && ['Pending', 'Approved', 'Rejected'].includes(status)) {
      filter.approvalStatus = status;
    }

    const sellers = await User.find(filter)
      .select('-password')
      .populate('agencyId', 'name companyName email agencyCode')
      .sort({ createdAt: -1 })
      .lean();

    // Attach sub-agents list under each Agency for expandable Admin dropdown view
    const agencyIds = sellers
      .filter((s) => s.role === 'Agency')
      .map((s) => s._id);

    let subAgentsByAgency = new Map();
    if (agencyIds.length > 0) {
      const subAgents = await User.find({
        agencyId: { $in: agencyIds },
        role: 'Individual Agent',
      })
        .select('-password')
        .sort({ createdAt: -1 })
        .lean();

      const subIds = subAgents.map((sub) => sub._id);
      const subIdSet = new Set(subIds.map((id) => id.toString()));
      const propCounts = new Map();

      if (subIds.length > 0) {
        const subProps = await Property.find({
          $or: [{ assignedAgentId: { $in: subIds } }, { sellerId: { $in: subIds } }],
        })
          .select('assignedAgentId sellerId')
          .lean();

        subProps.forEach((p) => {
          const matchedIds = new Set();
          const assignedStr = p.assignedAgentId?.toString();
          const sellerStr = p.sellerId?.toString();
          if (assignedStr && subIdSet.has(assignedStr)) matchedIds.add(assignedStr);
          if (sellerStr && subIdSet.has(sellerStr)) matchedIds.add(sellerStr);
          matchedIds.forEach((idStr) => {
            propCounts.set(idStr, (propCounts.get(idStr) || 0) + 1);
          });
        });
      }

      subAgents.forEach((sub) => {
        const key = sub.agencyId?.toString();
        if (!subAgentsByAgency.has(key)) subAgentsByAgency.set(key, []);
        subAgentsByAgency.get(key).push({
          ...sub,
          assignedPropertiesCount: propCounts.get(sub._id.toString()) || 0,
        });
      });
    }

    const enrichedSellers = sellers.map((s) => {
      if (s.role === 'Agency') {
        const subs = (subAgentsByAgency.get(s._id.toString()) || []).map((sub) => ({
          ...sub,
          agencyCode: sub.agencyCode || s.agencyCode || '',
        }));
        return { ...s, subAgents: subs };
      }
      return s;
    });

    res.json({
      success: true,
      count: enrichedSellers.length,
      sellers: enrichedSellers,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Approve or Reject a seller account
 * @route   PATCH /api/admin/sellers/:id/approval
 * @access  Private (Admin, Super Admin)
 */
const updateSellerApproval = async (req, res, next) => {
  try {
    const { approvalStatus, rejectionReason } = req.body;

    if (!['Approved', 'Rejected'].includes(approvalStatus)) {
      return res.status(400).json({
        success: false,
        message: "approvalStatus must be either 'Approved' or 'Rejected'",
      });
    }

    const seller = await User.findById(req.params.id).select('-password');
    if (!seller) {
      return res.status(404).json({ success: false, message: 'Seller not found' });
    }

    if (!SELLER_ROLES.includes(seller.role)) {
      return res.status(400).json({
        success: false,
        message: 'Only seller accounts require onboarding approval',
      });
    }

    seller.approvalStatus = approvalStatus;
    seller.rejectionReason = approvalStatus === 'Rejected' ? (rejectionReason || '') : '';

    if (
      approvalStatus === 'Approved' &&
      seller.role === 'Channel Partner' &&
      !seller.partnerCode
    ) {
      seller.partnerCode = await User.generateUniquePartnerCode();
    }

    await seller.save();

    emitRealtimeEvent({
      type: 'seller:approval_updated',
      payload: {
        sellerId: seller._id,
        approvalStatus,
        partnerCode: seller.partnerCode || '',
        actorId: req.user._id,
      },
      audiences: ['public', 'admins', `user:${seller._id}`],
    });

    res.json({
      success: true,
      message:
        approvalStatus === 'Approved' && seller.role === 'Channel Partner' && seller.partnerCode
          ? `Channel Partner ${seller.name} approved with Partner Code ${seller.partnerCode}`
          : `Seller ${seller.name} has been ${approvalStatus.toLowerCase()}`,
      seller,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    List properties for Admin review (filterable by status)
 * @route   GET /api/admin/properties
 * @access  Private (Admin, Super Admin)
 */
const getAdminProperties = async (req, res, next) => {
  try {
    const { status } = req.query;
    const filter = {};
    if (status && ['Pending', 'Approved', 'Rejected'].includes(status)) {
      filter.approvalStatus = status;
    }

    const properties = await Property.find(filter)
      .populate(
        'sellerId',
        'name email phone role companyName approvalStatus agencyId agencyCode agentId partnerCode'
      )
      .populate('agencyId', 'name companyName agencyCode')
      .populate('assignedAgentId', 'name email phone agentId')
      .sort({ createdAt: -1 })
      .lean();

    res.json({
      success: true,
      count: properties.length,
      properties,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Approve or Reject a property listing
 * @route   PATCH /api/admin/properties/:id/approval
 * @access  Private (Admin, Super Admin)
 */
const updatePropertyApproval = async (req, res, next) => {
  try {
    const { approvalStatus, rejectionReason } = req.body;

    if (!['Approved', 'Rejected'].includes(approvalStatus)) {
      return res.status(400).json({
        success: false,
        message: "approvalStatus must be either 'Approved' or 'Rejected'",
      });
    }

    const property = await Property.findById(req.params.id).populate('sellerId', 'name email');
    if (!property) {
      return res.status(404).json({ success: false, message: 'Property not found' });
    }

    property.approvalStatus = approvalStatus;
    property.rejectionReason = approvalStatus === 'Rejected' ? (rejectionReason || '') : '';
    await property.save();

    const targetUserIds = extractUserIds([
      property.sellerId,
      property.agencyId,
      property.assignedAgentId,
    ]);

    emitRealtimeEvent({
      type: 'property:approval_updated',
      payload: {
        propertyId: property._id,
        approvalStatus,
        sellerType: property.sellerType,
        targetUserIds,
        actorId: req.user._id,
      },
      audiences: [
        'public',
        'admins',
        ...buildUserAudiences([
          property.sellerId,
          property.agencyId,
          property.assignedAgentId,
        ]),
      ],
    });

    res.json({
      success: true,
      message: `Property "${property.title}" has been ${approvalStatus.toLowerCase()}`,
      property,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    List platform users (Super Admin sees all roles; Admin sees Sellers & Buyers)
 * @route   GET /api/admin/users
 * @access  Private (Admin, Super Admin)
 */
const getAllUsers = async (req, res, next) => {
  try {
    const { role, search } = req.query;
    const filter = {};

    if (req.user.role === 'Admin') {
      filter.role =
        role && role !== 'All' && ALL_ROLES.includes(role) && !['Admin', 'Super Admin'].includes(role)
          ? role
          : { $nin: ['Admin', 'Super Admin'] };
    } else if (role && role !== 'All' && ALL_ROLES.includes(role)) {
      filter.role = role;
    }

    if (search && search.trim()) {
      const regex = new RegExp(search.trim(), 'i');
      filter.$or = [
        { name: regex },
        { email: regex },
        { phone: regex },
        { agencyCode: regex },
        { partnerCode: regex },
        { agentId: regex },
        { companyName: regex },
      ];
    }

    const users = await User.find(filter)
      .select('-password')
      .populate('agencyId', 'name companyName agencyCode')
      .sort({ createdAt: -1 })
      .lean();

    res.json({
      success: true,
      count: users.length,
      users,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Create a new Admin account (Super Admin only)
 * @route   POST /api/admin/create-admin
 * @access  Private (Super Admin)
 */
const createAdminUser = async (req, res, next) => {
  try {
    const { name, email, phone, password } = req.body;

    if (!name || !email || !phone || !password) {
      return res.status(400).json({
        success: false,
        message: 'Name, email, 10-digit phone, and password are all required',
      });
    }

    const trimmedName = String(name).trim();
    if (trimmedName.length < 2) {
      return res.status(400).json({
        success: false,
        message: 'Admin name must be at least 2 characters',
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

    const adminUser = await User.create({
      name: trimmedName,
      email: trimmedEmail,
      phone: cleanPhone,
      password,
      role: 'Admin',
      approvalStatus: 'Approved',
      companyName: 'PropVista Admin Desk',
    });

    emitRealtimeEvent({
      type: 'admin:users_updated',
      payload: { userId: adminUser._id, actorId: req.user._id },
      audiences: ['superadmin'],
    });

    res.status(201).json({
      success: true,
      message: `Admin account "${adminUser.name}" created successfully`,
      user: {
        _id: adminUser._id,
        name: adminUser.name,
        email: adminUser.email,
        phone: adminUser.phone,
        role: adminUser.role,
        approvalStatus: adminUser.approvalStatus,
        isSuspended: adminUser.isSuspended,
        companyName: adminUser.companyName,
        createdAt: adminUser.createdAt,
      },
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Toggle suspension status on a user (Admin cannot suspend Admin/Super Admin)
 * @route   PATCH /api/admin/users/:id/suspend
 * @access  Private (Admin, Super Admin)
 */
const toggleSuspendUser = async (req, res, next) => {
  try {
    const targetUser = await User.findById(req.params.id).select('-password');
    if (!targetUser) {
      return res.status(404).json({ success: false, message: 'User not found' });
    }

    if (targetUser._id.toString() === req.user._id.toString()) {
      return res.status(400).json({
        success: false,
        message: 'You cannot suspend your own account',
      });
    }

    if (req.user.role === 'Admin' && ['Admin', 'Super Admin'].includes(targetUser.role)) {
      return res.status(403).json({
        success: false,
        message: 'Only Super Admin can suspend or reactivate Admin accounts',
      });
    }

    const nextSuspended =
      typeof req.body.isSuspended === 'boolean'
        ? req.body.isSuspended
        : !targetUser.isSuspended;

    targetUser.isSuspended = nextSuspended;
    targetUser.suspendedAt = nextSuspended ? new Date() : null;
    await targetUser.save();

    emitRealtimeEvent({
      type: 'user:suspension_updated',
      payload: {
        userId: targetUser._id,
        isSuspended: nextSuspended,
        actorId: req.user._id,
      },
      audiences: ['superadmin', 'admins', `user:${targetUser._id}`],
    });

    res.json({
      success: true,
      message: nextSuspended
        ? `User "${targetUser.name}" has been suspended by Super Admin.`
        : `User "${targetUser.name}" has been reactivated.`,
      user: targetUser,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Delete a user account (Admin cannot delete Admin/Super Admin)
 * @route   DELETE /api/admin/users/:id
 * @access  Private (Admin, Super Admin)
 */
const deleteUserAccount = async (req, res, next) => {
  try {
    const targetUser = await User.findById(req.params.id);
    if (!targetUser) {
      return res.status(404).json({ success: false, message: 'User not found' });
    }

    if (targetUser._id.toString() === req.user._id.toString()) {
      return res.status(400).json({
        success: false,
        message: 'You cannot delete your own active account',
      });
    }

    if (targetUser.role === 'Super Admin') {
      return res.status(403).json({
        success: false,
        message: 'Super Admin accounts cannot be deleted',
      });
    }

    if (req.user.role === 'Admin' && targetUser.role === 'Admin') {
      return res.status(403).json({
        success: false,
        message: 'Only Super Admin can delete Admin accounts',
      });
    }

    await Promise.all([
      Property.updateMany({ assignedAgentId: targetUser._id }, { assignedAgentId: null }),
      Lead.updateMany({ assignedAgentId: targetUser._id }, { assignedAgentId: null }),
      Lead.updateMany({ channelPartnerId: targetUser._id }, { channelPartnerId: null }),
      SiteVisit.updateMany(
        { assignedAgentId: targetUser._id, status: 'Requested' },
        { assignedAgentId: null }
      ),
    ]);

    const deletedName = targetUser.name;
    const deletedId = targetUser._id;
    await targetUser.deleteOne();

    emitRealtimeEvent({
      type: 'user:deleted',
      payload: { userId: deletedId, actorId: req.user._id },
      audiences: ['superadmin', 'admins', 'public', `user:${deletedId}`],
    });

    res.json({
      success: true,
      message: `Account "${deletedName}" has been permanently deleted.`,
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getSellers,
  updateSellerApproval,
  getAdminProperties,
  updatePropertyApproval,
  getAllUsers,
  createAdminUser,
  toggleSuspendUser,
  deleteUserAccount,
};
