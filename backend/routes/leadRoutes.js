const express = require('express');
const { createLead, getLeads, updateLeadStatus, addLeadReply } = require('../controllers/leadController');
const { protect } = require('../middleware/authMiddleware');
const { authorizeRoles, requireApprovedSeller } = require('../middleware/roleMiddleware');
const { ALL_ROLES, SELLER_ROLES } = require('../models/User');

const router = express.Router();

router.use(protect);

router.get('/', authorizeRoles(...ALL_ROLES), getLeads);
router.post('/', authorizeRoles('Buyer'), createLead);
router.post('/:id/reply', authorizeRoles(...ALL_ROLES), requireApprovedSeller, addLeadReply);
router.patch(
  '/:id/status',
  authorizeRoles(...SELLER_ROLES, 'Admin', 'Super Admin'),
  requireApprovedSeller,
  updateLeadStatus
);

module.exports = router;
