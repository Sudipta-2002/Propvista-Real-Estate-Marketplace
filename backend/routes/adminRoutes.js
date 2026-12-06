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

// Shared Admin & Super Admin moderation and user management routes
router.get('/sellers', authorizeRoles('Admin', 'Super Admin'), getSellers);
router.patch('/sellers/:id/approval', authorizeRoles('Admin', 'Super Admin'), updateSellerApproval);
router.get('/properties', authorizeRoles('Admin', 'Super Admin'), getAdminProperties);
router.patch('/properties/:id/approval', authorizeRoles('Admin', 'Super Admin'), updatePropertyApproval);
router.get('/users', authorizeRoles('Admin', 'Super Admin'), getAllUsers);
router.patch('/users/:id/suspend', authorizeRoles('Admin', 'Super Admin'), toggleSuspendUser);
router.delete('/users/:id', authorizeRoles('Admin', 'Super Admin'), deleteUserAccount);

// Super Admin-only Admin creation
router.post('/create-admin', authorizeRoles('Super Admin'), createAdminUser);

module.exports = router;
