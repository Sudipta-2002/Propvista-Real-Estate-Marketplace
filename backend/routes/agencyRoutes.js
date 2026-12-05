const express = require('express');
const {
  getSubAgents,
  createSubAgent,
  toggleBlockSubAgent,
  removeSubAgent,
  assignPropertyToAgent,
  assignLeadToAgent,
} = require('../controllers/agencyController');
const { protect } = require('../middleware/authMiddleware');
const { authorizeRoles, requireApprovedSeller } = require('../middleware/roleMiddleware');

const router = express.Router();

router.use(protect, authorizeRoles('Agency'), requireApprovedSeller);

router.get('/agents', getSubAgents);
router.post('/agents', createSubAgent);
router.patch('/agents/:id/block', toggleBlockSubAgent);
router.delete('/agents/:id', removeSubAgent);
router.patch('/assign-property', assignPropertyToAgent);
router.patch('/assign-lead', assignLeadToAgent);

module.exports = router;
