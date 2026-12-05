const express = require('express');
const {
  getSellers,
  updateSellerApproval,
  getAdminProperties,
  updatePropertyApproval,
  getAllUsers,
  createAdminUser,
  toggleSuspendUser,
  deleteUserAccount,
} = require('../controllers/adminController');
const { protect } = require('../middleware/authMiddleware');
const { authorizeRoles } = require('../middleware/roleMiddleware');

const router = express.Router();

router.use(protect);

// Shared Admin & Super Admin moderation routes
router.get('/sellers', authorizeRoles('Admin', 'Super Admin'), getSellers);
router.patch('/sellers/:id/approval', authorizeRoles('Admin', 'Super Admin'), updateSellerApproval);
router.get('/properties', authorizeRoles('Admin', 'Super Admin'), getAdminProperties);
router.patch('/properties/:id/approval', authorizeRoles('Admin', 'Super Admin'), updatePropertyApproval);

// Super Admin-only governance routes
router.get('/users', authorizeRoles('Super Admin'), getAllUsers);
router.post('/create-admin', authorizeRoles('Super Admin'), createAdminUser);
router.patch('/users/:id/suspend', authorizeRoles('Super Admin'), toggleSuspendUser);
router.delete('/users/:id', authorizeRoles('Super Admin'), deleteUserAccount);

module.exports = router;
