const { Lead, LEAD_STATUSES } = require('../models/Lead');
const { Property } = require('../models/Property');
const { User, SELLER_ROLES } = require('../models/User');
const { canManageSellerResource } = require('../middleware/roleMiddleware');
const { emitRealtimeEvent, buildUserAudiences, extractUserIds } = require('../utils/realtimeHub');

const populateLeadQuery = (query) =>
  query
    .populate('propertyId', 'title location price images listingType sellerId agencyId')
    .populate('buyerId', 'name email phone role')
    .populate('sellerId', 'name email phone role companyName')
    .populate('assignedAgentId', 'name email phone')
    .populate('channelPartnerId', 'name email phone partnerCode companyName');

/**
 * @desc    User sends an inquiry on a property, creating a Lead/Enquiry
 * @route   POST /api/leads
 * @access  Private (Any authenticated user except property owner/assigned agent)
 */
const createLead = async (req, res, next) => {
  try {
    const { propertyId, message, budget, partnerCode } = req.body;

    if (!propertyId || !message || !message.trim()) {
      return res.status(400).json({
        success: false,
        message: 'propertyId and inquiry message are required',
      });
    }

    const property = await Property.findById(propertyId);
    if (!property) {
      return res.status(404).json({ success: false, message: 'Property not found' });
    }

    const uid = req.user._id.toString();
    if (
      property.sellerId?.toString() === uid ||
      property.agencyId?.toString() === uid ||
      property.assignedAgentId?.toString() === uid
    ) {
      return res.status(400).json({
        success: false,
        message: 'You cannot send an inquiry on your own property listing',
      });
    }

    const finalBudget =
      budget !== undefined && budget !== '' ? Number(budget) : Number(property.price);
    if (finalBudget <= 0 || Number.isNaN(finalBudget)) {
      return res.status(400).json({
        success: false,
        message: 'Budget must be a valid positive number',
      });
    }

    if (property.approvalStatus !== 'Approved') {
      return res.status(400).json({
        success: false,
        message: 'Inquiries can only be submitted on approved properties',
      });
    }

    const referral = await User.resolveReferralPartner(partnerCode, req.user._id);

    const lead = await Lead.create({
      propertyId,
      buyerId: req.user._id,
      sellerId: property.sellerId,
      assignedAgentId: referral
        ? referral.channelPartnerId
        : property.assignedAgentId || null,
      channelPartnerId: referral ? referral.channelPartnerId : null,
      partnerCode: referral ? referral.partnerCode : null,
      message: message.trim(),
      budget: finalBudget,
      status: 'New',
    });

    const populated = await populateLeadQuery(Lead.findById(lead._id));

    const targetUserIds = extractUserIds([
      property.sellerId,
      property.agencyId,
      lead.assignedAgentId,
      lead.channelPartnerId,
    ]);

    emitRealtimeEvent({
      type: 'lead:updated',
      payload: {
        action: 'created',
        leadId: lead._id,
        propertyId,
        targetUserIds,
        actorId: req.user._id,
      },
      audiences: [
        'admins',
        ...buildUserAudiences([
          req.user._id,
          property.sellerId,
          property.agencyId,
          lead.assignedAgentId,
          lead.channelPartnerId,
        ]),
      ],
    });

    res.status(201).json({
      success: true,
      message: 'Enquiry sent successfully! The property owner will respond shortly.',
      lead: populated,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Get leads/enquiries scoped by user role (includes property owner's received enquiries + user's sent enquiries)
 * @route   GET /api/leads
 * @access  Private
 */
const getLeads = async (req, res, next) => {
  try {
    let filter = {};

    if (req.user.role === 'Buyer') {
      filter = { buyerId: req.user._id };
    } else if (req.user.role === 'Individual Agent' && req.user.agencyId) {
      filter = {
        $or: [
          { assignedAgentId: req.user._id },
          { sellerId: req.user._id },
          { buyerId: req.user._id },
        ],
      };
    } else if (!['Admin', 'Super Admin'].includes(req.user.role)) {
      const ownedProps = await Property.find({
        $or: [
          { sellerId: req.user._id },
          { agencyId: req.user._id },
          { assignedAgentId: req.user._id },
        ],
      })
        .select('_id')
        .lean();
      const propIds = ownedProps.map((p) => p._id);

      filter = {
        $or: [
          { sellerId: req.user._id },
          { assignedAgentId: req.user._id },
          { channelPartnerId: req.user._id },
          { propertyId: { $in: propIds } },
          { buyerId: req.user._id },
        ],
      };
    }

    const leads = await populateLeadQuery(Lead.find(filter)).sort({ createdAt: -1 }).lean();

    res.json({
      success: true,
      count: leads.length,
      leads,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Get the signed-in user's own enquiries & replies for a specific property
 * @route   GET /api/leads/property/:propertyId/my
 * @access  Private
 */
const getMyPropertyInquiries = async (req, res, next) => {
  try {
    const leads = await populateLeadQuery(
      Lead.find({
        propertyId: req.params.propertyId,
        buyerId: req.user._id,
      })
    )
      .sort({ createdAt: -1 })
      .lean();

    res.json({
      success: true,
      count: leads.length,
      leads,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Update lead pipeline status & notes
 * @route   PATCH /api/leads/:id/status
 * @access  Private (Sellers / Assigned Agent / Admin)
 */
const updateLeadStatus = async (req, res, next) => {
  try {
    const { status, notes } = req.body;

    if (!LEAD_STATUSES.includes(status)) {
      return res.status(400).json({
        success: false,
        message: `Invalid status. Allowed stages: ${LEAD_STATUSES.join(', ')}`,
      });
    }

    const lead = await Lead.findById(req.params.id).populate('propertyId', 'agencyId');
    if (!lead) {
      return res.status(404).json({ success: false, message: 'Lead not found' });
    }

    const resourceContext = {
      sellerId: lead.sellerId,
      agencyId: lead.propertyId?.agencyId || null,
      assignedAgentId: lead.assignedAgentId,
      channelPartnerId: lead.channelPartnerId,
    };

    if (!canManageSellerResource(req.user, resourceContext)) {
      return res.status(403).json({
        success: false,
        message: 'You are not authorized to update this lead',
      });
    }

    lead.status = status;
    if (notes !== undefined) lead.notes = notes.trim();
    await lead.save();

    const updated = await populateLeadQuery(Lead.findById(lead._id));

    const targetUserIds = extractUserIds([lead.buyerId]);

    emitRealtimeEvent({
      type: 'lead:updated',
      payload: {
        action: 'status',
        leadId: lead._id,
        propertyId: lead.propertyId?._id || lead.propertyId,
        status,
        targetUserIds,
        actorId: req.user._id,
      },
      audiences: [
        'admins',
        ...buildUserAudiences([
          lead.buyerId,
          lead.sellerId,
          lead.propertyId?.agencyId,
          lead.assignedAgentId,
          lead.channelPartnerId,
        ]),
      ],
    });

    res.json({
      success: true,
      message: `Lead stage updated to "${status}"`,
      lead: updated,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Add a reply message to an inquiry/lead (Buyer or Seller/Assigned Agent/Admin)
 * @route   POST /api/leads/:id/reply
 * @access  Private
 */
const addLeadReply = async (req, res, next) => {
  try {
    const { text } = req.body;

    if (!text || !text.trim()) {
      return res.status(400).json({
        success: false,
        message: 'Reply message text is required',
      });
    }

    const lead = await Lead.findById(req.params.id).populate('propertyId', 'agencyId sellerId');
    if (!lead) {
      return res.status(404).json({ success: false, message: 'Lead not found' });
    }

    const isBuyerOwner = lead.buyerId.toString() === req.user._id.toString();
    const resourceContext = {
      sellerId: lead.sellerId || lead.propertyId?.sellerId,
      agencyId: lead.propertyId?.agencyId || null,
      assignedAgentId: lead.assignedAgentId,
      channelPartnerId: lead.channelPartnerId,
    };

    if (!isBuyerOwner && !canManageSellerResource(req.user, resourceContext)) {
      return res.status(403).json({
        success: false,
        message: 'You are not authorized to reply to this inquiry',
      });
    }

    if (!isBuyerOwner && SELLER_ROLES.includes(req.user.role) && req.user.approvalStatus !== 'Approved') {
      return res.status(403).json({
        success: false,
        message: 'Your seller account is awaiting Admin approval before replying to buyer enquiries.',
      });
    }

    lead.replies.push({
      senderId: req.user._id,
      senderName: req.user.name,
      senderRole: req.user.role,
      text: text.trim(),
    });

    // Automatically advance 'New' lead to 'Contacted' when seller replies
    if (!isBuyerOwner && lead.status === 'New') {
      lead.status = 'Contacted';
    }

    await lead.save();

    const updated = await populateLeadQuery(Lead.findById(lead._id));

    const targetUserIds = isBuyerOwner
      ? extractUserIds([
          lead.sellerId,
          lead.propertyId?.sellerId,
          lead.propertyId?.agencyId,
          lead.assignedAgentId,
          lead.channelPartnerId,
        ])
      : extractUserIds([lead.buyerId]);

    emitRealtimeEvent({
      type: 'lead:updated',
      payload: {
        action: 'reply',
        leadId: lead._id,
        propertyId: lead.propertyId?._id || lead.propertyId,
        targetUserIds,
        actorId: req.user._id,
      },
      audiences: [
        'admins',
        ...buildUserAudiences([
          lead.buyerId,
          lead.sellerId,
          lead.propertyId?.sellerId,
          lead.propertyId?.agencyId,
          lead.assignedAgentId,
          lead.channelPartnerId,
        ]),
      ],
    });

    res.status(201).json({
      success: true,
      message: 'Reply sent successfully',
      lead: updated,
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  createLead,
  getLeads,
  getMyPropertyInquiries,
  updateLeadStatus,
  addLeadReply,
};
