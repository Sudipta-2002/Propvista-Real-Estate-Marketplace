const { SELLER_ROLES } = require('../models/User');

/**
 * Restrict route access to specific user roles.
 * @param {...string} roles
 */
const authorizeRoles = (...roles) => {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({
        success: false,
        message: 'Authentication required',
      });
    }

    if (!roles.includes(req.user.role)) {
      return res.status(403).json({
        success: false,
        message: `Access denied: role '${req.user.role}' is not permitted to perform this action`,
      });
    }

    next();
  };
};

/**
 * Enforce that seller accounts must have approvalStatus === 'Approved'
 * before creating or managing live marketplace operations.
 */
const requireApprovedSeller = (req, res, next) => {
  if (!req.user) {
    return res.status(401).json({
      success: false,
      message: 'Authentication required',
    });
  }

  if (SELLER_ROLES.includes(req.user.role) && req.user.approvalStatus !== 'Approved') {
    const statusMsg =
      req.user.approvalStatus === 'Rejected'
        ? `Your seller account was rejected${req.user.rejectionReason ? `: ${req.user.rejectionReason}` : '.'}`
        : 'Your seller account is pending Admin approval. You cannot publish or manage listings until approved.';

    return res.status(403).json({
      success: false,
      message: statusMsg,
      approvalStatus: req.user.approvalStatus,
    });
  }

  next();
};

/**
 * Determine whether a user owns, oversees (as Agency), or is assigned to a seller resource
 * (Property, Lead, or SiteVisit).
 */
const canManageSellerResource = (user, resource) => {
  if (!user || !resource) return false;
  if (['Super Admin', 'Admin'].includes(user.role)) return true;

  const userId = user._id.toString();
  const sellerId = resource.sellerId?._id?.toString() || resource.sellerId?.toString();
  const agencyId = resource.agencyId?._id?.toString() || resource.agencyId?.toString();
  const assignedAgentId =
    resource.assignedAgentId?._id?.toString() || resource.assignedAgentId?.toString();
  const channelPartnerId =
    resource.channelPartnerId?._id?.toString() || resource.channelPartnerId?.toString();

  // Agency sub-agents can only manage resources explicitly assigned to them
  if (user.role === 'Individual Agent' && user.agencyId) {
    return assignedAgentId === userId;
  }

  if (user.role === 'Agency') {
    return sellerId === userId || agencyId === userId;
  }

  return (
    sellerId === userId ||
    assignedAgentId === userId ||
    channelPartnerId === userId
  );
};

module.exports = {
  authorizeRoles,
  requireApprovedSeller,
  canManageSellerResource,
};
