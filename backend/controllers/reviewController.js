const { Review } = require('../models/Review');
const { SiteVisit } = require('../models/SiteVisit');
const { Property } = require('../models/Property');
const { emitRealtimeEvent, buildUserAudiences } = require('../utils/realtimeHub');

/**
 * @desc    Submit a review for a property (requires a Completed site visit by the buyer)
 * @route   POST /api/reviews
 * @access  Private (Buyer)
 */
const createReview = async (req, res, next) => {
  try {
    const { propertyId, visitId, rating, comment } = req.body;

    if (!propertyId || !rating || !comment) {
      return res.status(400).json({
        success: false,
        message: 'propertyId, rating (1-5), and comment are required',
      });
    }

    const numericRating = Number(rating);
    if (Number.isNaN(numericRating) || numericRating < 1 || numericRating > 5) {
      return res.status(400).json({
        success: false,
        message: 'Rating must be between 1 and 5',
      });
    }

    const property = await Property.findById(propertyId);
    if (!property) {
      return res.status(404).json({ success: false, message: 'Property not found' });
    }

    // Verify completed site visit
    const visitQuery = {
      propertyId,
      buyerId: req.user._id,
      status: 'Completed',
    };
    if (visitId) visitQuery._id = visitId;

    const completedVisit = await SiteVisit.findOne(visitQuery);
    if (!completedVisit) {
      return res.status(403).json({
        success: false,
        message: 'You can only review a property after completing a scheduled site visit',
      });
    }

    const existingReview = await Review.findOne({
      propertyId,
      buyerId: req.user._id,
    });
    if (existingReview) {
      return res.status(409).json({
        success: false,
        message: 'You have already submitted a review for this property',
      });
    }

    const review = await Review.create({
      propertyId,
      sellerId: property.sellerId,
      buyerId: req.user._id,
      visitId: completedVisit._id,
      rating: numericRating,
      comment: comment.trim(),
    });

    // Recalculate property average rating and count
    const stats = await Review.aggregate([
      { $match: { propertyId: property._id } },
      {
        $group: {
          _id: '$propertyId',
          avgRating: { $avg: '$rating' },
          count: { $sum: 1 },
        },
      },
    ]);

    if (stats.length > 0) {
      property.averageRating = Number(stats[0].avgRating.toFixed(1));
      property.reviewCount = stats[0].count;
      await property.save();
    }

    const populated = await Review.findById(review._id)
      .populate('buyerId', 'name')
      .populate('visitId', 'visitDate timeSlot');

    emitRealtimeEvent({
      type: 'review:created',
      payload: {
        propertyId,
        reviewId: review._id,
        actorId: req.user._id,
      },
      audiences: [
        'public',
        'admins',
        ...buildUserAudiences([req.user._id, property.sellerId, property.agencyId]),
      ],
    });

    res.status(201).json({
      success: true,
      message: 'Review submitted successfully! Thank you for your feedback.',
      review: populated,
      averageRating: property.averageRating,
      reviewCount: property.reviewCount,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Get all reviews for a property
 * @route   GET /api/reviews/property/:propertyId
 * @access  Public
 */
const getPropertyReviews = async (req, res, next) => {
  try {
    const reviews = await Review.find({ propertyId: req.params.propertyId })
      .populate('buyerId', 'name')
      .populate('visitId', 'visitDate')
      .sort({ createdAt: -1 })
      .lean();

    res.json({
      success: true,
      count: reviews.length,
      reviews,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Check if the logged-in buyer can review a property (has completed visit & not yet reviewed)
 * @route   GET /api/reviews/eligibility/:propertyId
 * @access  Private (Buyer)
 */
const checkReviewEligibility = async (req, res, next) => {
  try {
    const { propertyId } = req.params;

    const [completedVisit, existingReview] = await Promise.all([
      SiteVisit.findOne({
        propertyId,
        buyerId: req.user._id,
        status: 'Completed',
      })
        .select('_id')
        .lean(),
      Review.findOne({
        propertyId,
        buyerId: req.user._id,
      })
        .select('_id')
        .lean(),
    ]);

    res.json({
      success: true,
      canReview: Boolean(completedVisit) && !existingReview,
      hasCompletedVisit: Boolean(completedVisit),
      alreadyReviewed: Boolean(existingReview),
      completedVisitId: completedVisit?._id || null,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Get all reviews submitted by the logged-in buyer
 * @route   GET /api/reviews/my
 * @access  Private (Buyer)
 */
const getMyReviews = async (req, res, next) => {
  try {
    const reviews = await Review.find({ buyerId: req.user._id })
      .populate('propertyId', 'title location price images listingType')
      .populate('visitId', 'visitDate timeSlot')
      .sort({ createdAt: -1 })
      .lean();

    res.json({
      success: true,
      count: reviews.length,
      reviews,
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  createReview,
  getPropertyReviews,
  checkReviewEligibility,
  getMyReviews,
};
