const express = require('express');
const {
  getSellers,
  updateSellerApproval,
  getAdminProperties,
  updatePropertyApproval,
} = require('../controllers/adminController');
const { protect } = require('../middleware/authMiddleware');
const { authorizeRoles } = require('../middleware/roleMiddleware');

const router = express.Router();

router.use(protect, authorizeRoles('Admin', 'Super Admin'));

router.get('/sellers', getSellers);
router.patch('/sellers/:id/approval', updateSellerApproval);
router.get('/properties', getAdminProperties);
router.patch('/properties/:id/approval', updatePropertyApproval);

module.exports = router;
