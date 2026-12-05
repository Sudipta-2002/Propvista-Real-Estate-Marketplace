const { User, SELLER_ROLES } = require('../models/User');
const { Property } = require('../models/Property');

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
      .sort({ createdAt: -1 });

    res.json({
      success: true,
      count: sellers.length,
      sellers,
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
    await seller.save();

    res.json({
      success: true,
      message: `Seller ${seller.name} has been ${approvalStatus.toLowerCase()}`,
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
      .populate('sellerId', 'name email phone role companyName approvalStatus')
      .populate('agencyId', 'name companyName')
      .populate('assignedAgentId', 'name email')
      .sort({ createdAt: -1 });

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

    res.json({
      success: true,
      message: `Property "${property.title}" has been ${approvalStatus.toLowerCase()}`,
      property,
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
};
