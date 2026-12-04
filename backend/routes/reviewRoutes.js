const express = require('express');
const {
  createReview,
  getPropertyReviews,
  checkReviewEligibility,
} = require('../controllers/reviewController');
const { protect } = require('../middleware/authMiddleware');
const { authorizeRoles } = require('../middleware/roleMiddleware');

const router = express.Router();

router.get('/property/:propertyId', getPropertyReviews);
router.get('/eligibility/:propertyId', protect, authorizeRoles('Buyer'), checkReviewEligibility);
router.post('/', protect, authorizeRoles('Buyer'), createReview);

module.exports = router;
