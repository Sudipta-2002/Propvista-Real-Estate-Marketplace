const { Lead, LEAD_STATUSES } = require('../models/Lead');
const { Property } = require('../models/Property');
const { canManageSellerResource } = require('../middleware/roleMiddleware');

/**
 * @desc    Buyer sends an inquiry on a property, creating a Lead
 * @route   POST /api/leads
 * @access  Private (Buyer)
 */
const createLead = async (req, res, next) => {
  try {
    const { propertyId, message, budget } = req.body;

    if (!propertyId || !message || !budget) {
      return res.status(400).json({
        success: false,
        message: 'propertyId, inquiry message, and budget are required',
      });
    }

    if (Number(budget) <= 0 || Number.isNaN(Number(budget))) {
      return res.status(400).json({
        success: false,
        message: 'Budget must be a valid positive number',
      });
    }

    const property = await Property.findById(propertyId);
    if (!property) {
      return res.status(404).json({ success: false, message: 'Property not found' });
    }

    if (property.approvalStatus !== 'Approved') {
      return res.status(400).json({
        success: false,
        message: 'Inquiries can only be submitted on approved properties',
      });
    }

    const lead = await Lead.create({
      propertyId,
      buyerId: req.user._id,
      sellerId: property.sellerId,
      assignedAgentId: property.assignedAgentId || null,
      message: message.trim(),
      budget: Number(budget),
      status: 'New',
    });

    const populated = await Lead.findById(lead._id)
      .populate('propertyId', 'title location price images listingType')
      .populate('buyerId', 'name email phone')
      .populate('sellerId', 'name email phone role companyName')
      .populate('assignedAgentId', 'name email phone');

    res.status(201).json({
      success: true,
      message: 'Inquiry sent successfully! The seller/agent will contact you shortly.',
      lead: populated,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Get leads scoped by user role
 * @route   GET /api/leads
 * @access  Private
 */
const getLeads = async (req, res, next) => {
  try {
    let filter = {};

    if (req.user.role === 'Buyer') {
      filter = { buyerId: req.user._id };
    } else if (req.user.role === 'Individual Agent' && req.user.agencyId) {
      filter = { assignedAgentId: req.user._id };
    } else if (req.user.role === 'Agency') {
      const agencyProps = await Property.find({
        $or: [{ sellerId: req.user._id }, { agencyId: req.user._id }],
      }).select('_id');
      const propIds = agencyProps.map((p) => p._id);
      filter = {
        $or: [{ sellerId: req.user._id }, { propertyId: { $in: propIds } }],
      };
    } else if (!['Admin', 'Super Admin'].includes(req.user.role)) {
      filter = {
        $or: [{ sellerId: req.user._id }, { assignedAgentId: req.user._id }],
      };
    }

    const leads = await Lead.find(filter)
      .populate('propertyId', 'title location price images listingType agencyId')
      .populate('buyerId', 'name email phone')
      .populate('sellerId', 'name email phone role companyName')
      .populate('assignedAgentId', 'name email phone')
      .sort({ createdAt: -1 });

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

    const updated = await Lead.findById(lead._id)
      .populate('propertyId', 'title location price images listingType')
      .populate('buyerId', 'name email phone')
      .populate('sellerId', 'name email phone role companyName')
      .populate('assignedAgentId', 'name email phone');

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

    const lead = await Lead.findById(req.params.id).populate('propertyId', 'agencyId');
    if (!lead) {
      return res.status(404).json({ success: false, message: 'Lead not found' });
    }

    const isBuyerOwner = lead.buyerId.toString() === req.user._id.toString();
    const resourceContext = {
      sellerId: lead.sellerId,
      agencyId: lead.propertyId?.agencyId || null,
      assignedAgentId: lead.assignedAgentId,
    };

    if (!isBuyerOwner && !canManageSellerResource(req.user, resourceContext)) {
      return res.status(403).json({
        success: false,
        message: 'You are not authorized to reply to this inquiry',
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

    const updated = await Lead.findById(lead._id)
      .populate('propertyId', 'title location price images listingType agencyId')
      .populate('buyerId', 'name email phone')
      .populate('sellerId', 'name email phone role companyName')
      .populate('assignedAgentId', 'name email phone');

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
  updateLeadStatus,
  addLeadReply,
};
