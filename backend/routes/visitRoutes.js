const express = require('express');
const {
  createVisit,
  getVisits,
  updateVisitStatus,
  getMyActiveVisitForProperty,
  getBookedSlotsForProperty,
} = require('../controllers/visitController');
const { protect } = require('../middleware/authMiddleware');
const { authorizeRoles, requireApprovedSeller } = require('../middleware/roleMiddleware');
const { ALL_ROLES } = require('../models/User');

const router = express.Router();

router.use(protect);

router.get('/', authorizeRoles(...ALL_ROLES), getVisits);
router.get('/booked-slots/:propertyId', authorizeRoles(...ALL_ROLES), getBookedSlotsForProperty);
router.get('/my-active/:propertyId', authorizeRoles('Buyer'), getMyActiveVisitForProperty);
router.post('/', authorizeRoles('Buyer'), createVisit);
router.patch('/:id/status', requireApprovedSeller, updateVisitStatus);

module.exports = router;
