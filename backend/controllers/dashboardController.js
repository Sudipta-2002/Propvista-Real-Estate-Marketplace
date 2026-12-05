const { User, SELLER_ROLES } = require('../models/User');
const { Property } = require('../models/Property');
const { Lead } = require('../models/Lead');
const { SiteVisit } = require('../models/SiteVisit');
const { Review } = require('../models/Review');

/**
 * @desc    Get live database counts per role for the dashboard
 * @route   GET /api/dashboard/stats
 * @access  Private
 */
const getDashboardStats = async (req, res, next) => {
  try {
    const role = req.user.role;
    const userId = req.user._id;

    if (role === 'Super Admin' || role === 'Admin') {
      const [
        pendingSellers,
        approvedSellers,
        pendingProperties,
        approvedProperties,
        totalListings,
        activeLeads,
        scheduledVisits,
        completedVisits,
        totalBuyers,
      ] = await Promise.all([
        User.countDocuments({ role: { $in: SELLER_ROLES }, approvalStatus: 'Pending' }),
        User.countDocuments({ role: { $in: SELLER_ROLES }, approvalStatus: 'Approved' }),
        Property.countDocuments({ approvalStatus: 'Pending' }),
        Property.countDocuments({ approvalStatus: 'Approved' }),
        Property.countDocuments(),
        Lead.countDocuments({ status: { $ne: 'Closed' } }),
        SiteVisit.countDocuments({ status: { $in: ['Requested', 'Confirmed'] } }),
        SiteVisit.countDocuments({ status: 'Completed' }),
        User.countDocuments({ role: 'Buyer' }),
      ]);

      return res.json({
        success: true,
        role,
        stats: {
          pendingSellers,
          approvedSellers,
          pendingProperties,
          approvedProperties,
          totalListings,
          activeLeads,
          scheduledVisits,
          completedVisits,
          totalBuyers,
        },
      });
    }

    if (role === 'Buyer') {
      const [
        totalInquiries,
        requestedVisits,
        confirmedVisits,
        completedVisits,
        reviewsSubmitted,
      ] = await Promise.all([
        Lead.countDocuments({ buyerId: userId }),
        SiteVisit.countDocuments({ buyerId: userId, status: 'Requested' }),
        SiteVisit.countDocuments({ buyerId: userId, status: 'Confirmed' }),
        SiteVisit.countDocuments({ buyerId: userId, status: 'Completed' }),
        Review.countDocuments({ buyerId: userId }),
      ]);

      return res.json({
        success: true,
        role,
        stats: {
          totalInquiries,
          requestedVisits,
          confirmedVisits,
          scheduledVisits: requestedVisits + confirmedVisits,
          completedVisits,
          reviewsSubmitted,
        },
      });
    }

    if (role === 'Agency') {
      const agencyPropQuery = { $or: [{ sellerId: userId }, { agencyId: userId }] };
      const agencyProps = await Property.find(agencyPropQuery).select('_id').lean();
      const propIds = agencyProps.map((p) => p._id);

      const [
        totalListings,
        pendingProperties,
        approvedProperties,
        activeLeads,
        scheduledVisits,
        completedVisits,
        subAgentsCount,
      ] = await Promise.all([
        Property.countDocuments(agencyPropQuery),
        Property.countDocuments({ ...agencyPropQuery, approvalStatus: 'Pending' }),
        Property.countDocuments({ ...agencyPropQuery, approvalStatus: 'Approved' }),
        Lead.countDocuments({
          $or: [{ sellerId: userId }, { propertyId: { $in: propIds } }],
          status: { $ne: 'Closed' },
        }),
        SiteVisit.countDocuments({
          $or: [{ sellerId: userId }, { propertyId: { $in: propIds } }],
          status: { $in: ['Requested', 'Confirmed'] },
        }),
        SiteVisit.countDocuments({
          $or: [{ sellerId: userId }, { propertyId: { $in: propIds } }],
          status: 'Completed',
        }),
        User.countDocuments({ agencyId: userId, role: 'Individual Agent' }),
      ]);

      return res.json({
        success: true,
        role,
        stats: {
          totalListings,
          pendingProperties,
          approvedProperties,
          activeLeads,
          scheduledVisits,
          completedVisits,
          subAgentsCount,
        },
      });
    }

    // Individual Agent (sub-agent or independent) and all other Seller roles
    const isSubAgent = role === 'Individual Agent' && Boolean(req.user.agencyId);
    const propFilter = isSubAgent
      ? { assignedAgentId: userId }
      : { $or: [{ sellerId: userId }, { assignedAgentId: userId }] };
    const sellerProps = await Property.find(propFilter).select('_id').lean();
    const sellerPropIds = sellerProps.map((p) => p._id);

    const leadFilter = isSubAgent
      ? { assignedAgentId: userId, status: { $ne: 'Closed' } }
      : {
          $or: [
            { sellerId: userId },
            { assignedAgentId: userId },
            { channelPartnerId: userId },
            { propertyId: { $in: sellerPropIds } },
          ],
          status: { $ne: 'Closed' },
        };
    const visitFilterBase = isSubAgent
      ? { assignedAgentId: userId }
      : {
          $or: [
            { sellerId: userId },
            { assignedAgentId: userId },
            { channelPartnerId: userId },
          ],
        };

    const [
      totalListings,
      pendingProperties,
      approvedProperties,
      activeLeads,
      scheduledVisits,
      completedVisits,
    ] = await Promise.all([
      Property.countDocuments(propFilter),
      Property.countDocuments({ ...propFilter, approvalStatus: 'Pending' }),
      Property.countDocuments({ ...propFilter, approvalStatus: 'Approved' }),
      Lead.countDocuments(leadFilter),
      SiteVisit.countDocuments({ ...visitFilterBase, status: { $in: ['Requested', 'Confirmed'] } }),
      SiteVisit.countDocuments({ ...visitFilterBase, status: 'Completed' }),
    ]);

    return res.json({
      success: true,
      role,
      stats: {
        totalListings,
        pendingProperties,
        approvedProperties,
        activeLeads,
        scheduledVisits,
        completedVisits,
      },
    });
  } catch (error) {
    next(error);
  }
};

module.exports = { getDashboardStats };
