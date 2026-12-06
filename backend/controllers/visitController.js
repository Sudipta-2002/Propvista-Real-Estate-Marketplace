const { SiteVisit, VISIT_TIME_SLOTS, VISIT_STATUSES } = require('../models/SiteVisit');
const { Property } = require('../models/Property');
const { Lead } = require('../models/Lead');
const { User } = require('../models/User');
const { canManageSellerResource } = require('../middleware/roleMiddleware');
const { emitRealtimeEvent, buildUserAudiences, extractUserIds } = require('../utils/realtimeHub');

const populateVisitQuery = (query) =>
  query
    .populate('propertyId', 'title location price images sellerType agencyId')
    .populate('buyerId', 'name email phone')
    .populate('sellerId', 'name email phone role companyName')
    .populate('assignedAgentId', 'name email phone')
    .populate('channelPartnerId', 'name email phone partnerCode companyName');

/**
 * @desc    Buyer requests a site visit on an Approved property
 * @route   POST /api/visits
 * @access  Private (Buyer)
 */
const createVisit = async (req, res, next) => {
  try {
    const { propertyId, visitDate, timeSlot, buyerNotes, partnerCode } = req.body;

    if (!propertyId || !visitDate || !timeSlot) {
      return res.status(400).json({
        success: false,
        message: 'propertyId, visitDate (YYYY-MM-DD), and timeSlot are required',
      });
    }

    if (!VISIT_TIME_SLOTS.includes(timeSlot)) {
      return res.status(400).json({
        success: false,
        message: `Invalid timeSlot. Allowed slots: ${VISIT_TIME_SLOTS.join(', ')}`,
      });
    }

    const today = new Date().toISOString().split('T')[0];
    if (visitDate < today) {
      return res.status(400).json({
        success: false,
        message: 'Visit date cannot be in the past',
      });
    }

    const property = await Property.findById(propertyId);
    if (!property) {
      return res.status(404).json({ success: false, message: 'Property not found' });
    }

    if (property.approvalStatus !== 'Approved') {
      return res.status(400).json({
        success: false,
        message: 'Site visits can only be scheduled for approved properties',
      });
    }

    const existingActiveVisit = await SiteVisit.findOne({
      propertyId,
      buyerId: req.user._id,
      status: { $in: ['Requested', 'Confirmed'] },
    });

    if (existingActiveVisit) {
      return res.status(409).json({
        success: false,
        message: `You already have an active (${existingActiveVisit.status}) visit for this property on ${existingActiveVisit.visitDate} (${existingActiveVisit.timeSlot}). You can book another slot only after it is Completed or Cancelled.`,
      });
    }

    const slotAlreadyBooked = await SiteVisit.findOne({
      propertyId,
      visitDate,
      timeSlot,
      status: { $in: ['Requested', 'Confirmed'] },
    }).select('_id');

    if (slotAlreadyBooked) {
      return res.status(409).json({
        success: false,
        message: `This time slot (${timeSlot}) on ${visitDate} is already full for this property. Please select another slot.`,
      });
    }

    const referral = await User.resolveReferralPartner(partnerCode, req.user._id);

    const visit = await SiteVisit.create({
      propertyId,
      buyerId: req.user._id,
      sellerId: property.sellerId,
      assignedAgentId: referral
        ? referral.channelPartnerId
        : property.assignedAgentId || null,
      channelPartnerId: referral ? referral.channelPartnerId : null,
      partnerCode: referral ? referral.partnerCode : null,
      visitDate,
      timeSlot,
      status: 'Requested',
      buyerNotes: buyerNotes ? buyerNotes.trim() : '',
    });

    // If buyer also has an open Lead in 'New' or 'Contacted', advance it to 'Visit Scheduled'
    await Lead.updateMany(
      {
        propertyId,
        buyerId: req.user._id,
        status: { $in: ['New', 'Contacted'] },
      },
      { status: 'Visit Scheduled' }
    );

    const populated = await populateVisitQuery(SiteVisit.findById(visit._id));

    const targetUserIds = extractUserIds([
      property.sellerId,
      property.agencyId,
      visit.assignedAgentId,
      visit.channelPartnerId,
    ]);

    emitRealtimeEvent({
      type: 'visit:updated',
      payload: {
        action: 'created',
        visitId: visit._id,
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
          visit.assignedAgentId,
          visit.channelPartnerId,
        ]),
      ],
    });

    emitRealtimeEvent({
      type: 'visit:slots_updated',
      payload: {
        propertyId,
        actorId: req.user._id,
      },
      audiences: ['public'],
    });

    res.status(201).json({
      success: true,
      message: 'Site visit requested successfully! Awaiting seller/agent confirmation.',
      visit: populated,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Get site visits scoped by user role
 * @route   GET /api/visits
 * @access  Private
 */
const getVisits = async (req, res, next) => {
  try {
    let filter = {};

    if (req.user.role === 'Buyer') {
      filter = { buyerId: req.user._id };
    } else if (req.user.role === 'Individual Agent' && req.user.agencyId) {
      filter = { assignedAgentId: req.user._id };
    } else if (req.user.role === 'Agency') {
      const agencyProps = await Property.find({
        $or: [{ sellerId: req.user._id }, { agencyId: req.user._id }],
      })
        .select('_id')
        .lean();
      const propIds = agencyProps.map((p) => p._id);
      filter = {
        $or: [{ sellerId: req.user._id }, { propertyId: { $in: propIds } }],
      };
    } else if (!['Admin', 'Super Admin'].includes(req.user.role)) {
      filter = {
        $or: [
          { sellerId: req.user._id },
          { assignedAgentId: req.user._id },
          { channelPartnerId: req.user._id },
        ],
      };
    }

    const visits = await populateVisitQuery(SiteVisit.find(filter))
      .sort({
        visitDate: 1,
        createdAt: -1,
      })
      .lean();

    res.json({
      success: true,
      count: visits.length,
      visits,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Update site visit status (Confirm / Complete / Cancel) with Double-Booking Check
 * @route   PATCH /api/visits/:id/status
 * @access  Private
 */
const updateVisitStatus = async (req, res, next) => {
  try {
    const { status, sellerNotes } = req.body;

    if (!VISIT_STATUSES.includes(status)) {
      return res.status(400).json({
        success: false,
        message: `Invalid status. Allowed: ${VISIT_STATUSES.join(', ')}`,
      });
    }

    const visit = await SiteVisit.findById(req.params.id).populate(
      'propertyId',
      'title sellerId agencyId assignedAgentId'
    );

    if (!visit) {
      return res.status(404).json({ success: false, message: 'Site visit not found' });
    }

    const isBuyerOwner = visit.buyerId.toString() === req.user._id.toString();

    if (req.user.role === 'Buyer') {
      if (!isBuyerOwner) {
        return res.status(403).json({ success: false, message: 'Access denied' });
      }
      if (status !== 'Cancelled') {
        return res.status(403).json({
          success: false,
          message: 'Buyers can only cancel their own visit requests',
        });
      }
      if (visit.status === 'Completed') {
        return res.status(400).json({
          success: false,
          message: 'Completed visits cannot be cancelled',
        });
      }
    } else {
      const resourceContext = {
        sellerId: visit.sellerId,
        agencyId: visit.propertyId?.agencyId || null,
        assignedAgentId: visit.assignedAgentId,
        channelPartnerId: visit.channelPartnerId,
      };

      if (!canManageSellerResource(req.user, resourceContext)) {
        return res.status(403).json({
          success: false,
          message: 'You are not authorized to manage this site visit',
        });
      }
    }

    // Double-Booking Prevention before confirming a visit
    if (status === 'Confirmed') {
      const effectiveHandlerId =
        visit.channelPartnerId || visit.assignedAgentId || visit.sellerId;

      const conflictingVisit = await SiteVisit.findOne({
        _id: { $ne: visit._id },
        status: 'Confirmed',
        visitDate: visit.visitDate,
        timeSlot: visit.timeSlot,
        $or: [
          { propertyId: visit.propertyId._id },
          { assignedAgentId: effectiveHandlerId },
          { channelPartnerId: effectiveHandlerId },
          { assignedAgentId: null, sellerId: effectiveHandlerId },
        ],
      }).populate('propertyId', 'title');

      if (conflictingVisit) {
        const isSameProperty =
          conflictingVisit.propertyId?._id?.toString() === visit.propertyId._id.toString();

        return res.status(409).json({
          success: false,
          message: isSameProperty
            ? `Double-booking prevented: This property already has a confirmed visit on ${visit.visitDate} during ${visit.timeSlot}.`
            : `Double-booking prevented: The assigned seller/agent already has a confirmed visit for "${conflictingVisit.propertyId?.title || 'another property'}" on ${visit.visitDate} during ${visit.timeSlot}.`,
        });
      }
    }

    visit.status = status;
    if (sellerNotes !== undefined && req.user.role !== 'Buyer') {
      visit.sellerNotes = sellerNotes.trim();
    }
    await visit.save();

    if (status === 'Confirmed') {
      await Lead.updateMany(
        {
          propertyId: visit.propertyId._id,
          buyerId: visit.buyerId,
          status: { $in: ['New', 'Contacted'] },
        },
        { status: 'Visit Scheduled' }
      );
    }

    const updated = await populateVisitQuery(SiteVisit.findById(visit._id));

    const targetUserIds =
      req.user.role === 'Buyer'
        ? extractUserIds([
            visit.sellerId,
            visit.propertyId?.agencyId,
            visit.assignedAgentId,
            visit.channelPartnerId,
          ])
        : extractUserIds([visit.buyerId]);

    emitRealtimeEvent({
      type: 'visit:updated',
      payload: {
        action: 'status',
        visitId: visit._id,
        propertyId: visit.propertyId?._id || visit.propertyId,
        status,
        targetUserIds,
        actorId: req.user._id,
      },
      audiences: [
        'admins',
        ...buildUserAudiences([
          visit.buyerId,
          visit.sellerId,
          visit.propertyId?.agencyId,
          visit.assignedAgentId,
          visit.channelPartnerId,
        ]),
      ],
    });

    emitRealtimeEvent({
      type: 'visit:slots_updated',
      payload: {
        propertyId: visit.propertyId?._id || visit.propertyId,
        actorId: req.user._id,
      },
      audiences: ['public'],
    });

    res.json({
      success: true,
      message: `Site visit status updated to ${status}`,
      visit: updated,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Check if logged-in Buyer has an active (Requested or Confirmed) visit for a property
 * @route   GET /api/visits/my-active/:propertyId
 * @access  Private (Buyer)
 */
const getMyActiveVisitForProperty = async (req, res, next) => {
  try {
    const activeVisit = await SiteVisit.findOne({
      propertyId: req.params.propertyId,
      buyerId: req.user._id,
      status: { $in: ['Requested', 'Confirmed'] },
    }).lean();

    res.json({
      success: true,
      activeVisit: activeVisit || null,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Get already booked (Requested or Confirmed) time slots for a property on a given date
 * @route   GET /api/visits/booked-slots/:propertyId?date=YYYY-MM-DD
 * @access  Private
 */
const getBookedSlotsForProperty = async (req, res, next) => {
  try {
    const { propertyId } = req.params;
    const { date } = req.query;

    const filter = {
      propertyId,
      status: { $in: ['Requested', 'Confirmed'] },
    };
    if (date && /^\d{4}-\d{2}-\d{2}$/.test(String(date))) {
      filter.visitDate = String(date);
    }

    const visits = await SiteVisit.find(filter).select('visitDate timeSlot -_id').lean();
    const bookedSlots = [...new Set(visits.map((v) => v.timeSlot))];

    res.json({
      success: true,
      bookedSlots,
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  createVisit,
  getVisits,
  updateVisitStatus,
  getMyActiveVisitForProperty,
  getBookedSlotsForProperty,
};
