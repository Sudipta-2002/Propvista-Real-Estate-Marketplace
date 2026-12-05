const express = require('express');
const {
  createLead,
  getLeads,
  getMyPropertyInquiries,
  updateLeadStatus,
  addLeadReply,
} = require('../controllers/leadController');
const { protect } = require('../middleware/authMiddleware');
const { authorizeRoles, requireApprovedSeller } = require('../middleware/roleMiddleware');
const { ALL_ROLES, SELLER_ROLES } = require('../models/User');

const router = express.Router();

router.use(protect);

router.get('/', authorizeRoles(...ALL_ROLES), getLeads);
router.get('/property/:propertyId/my', authorizeRoles(...ALL_ROLES), getMyPropertyInquiries);
router.post('/', authorizeRoles(...ALL_ROLES), createLead);
router.post('/:id/reply', authorizeRoles(...ALL_ROLES), addLeadReply);
router.patch(
  '/:id/status',
  authorizeRoles(...SELLER_ROLES, 'Admin', 'Super Admin'),
  requireApprovedSeller,
  updateLeadStatus
);

module.exports = router;
