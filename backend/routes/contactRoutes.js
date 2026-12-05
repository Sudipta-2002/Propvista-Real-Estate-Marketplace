const express = require('express');
const {
  submitContactMessage,
  getAllContactMessages,
  updateContactMessageStatus,
} = require('../controllers/contactController');
const { protect } = require('../middleware/authMiddleware');
const { authorizeRoles } = require('../middleware/roleMiddleware');

const router = express.Router();

router.post('/', submitContactMessage);
router.get('/', protect, authorizeRoles('Admin', 'Super Admin'), getAllContactMessages);
router.patch('/:id', protect, authorizeRoles('Admin', 'Super Admin'), updateContactMessageStatus);

module.exports = router;
