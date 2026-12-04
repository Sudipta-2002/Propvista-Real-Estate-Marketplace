const express = require('express');
const {
  register,
  login,
  getMe,
  updateProfile,
  verifyForgotPassword,
  resetPassword,
} = require('../controllers/authController');
const { protect } = require('../middleware/authMiddleware');
const { uploadProfilePicture } = require('../middleware/uploadMiddleware');

const router = express.Router();

router.post('/register', register);
router.post('/login', login);
router.post('/forgot-password/verify', verifyForgotPassword);
router.post('/forgot-password/reset', resetPassword);
router.get('/me', protect, getMe);
router.put('/profile', protect, uploadProfilePicture.single('profilePicture'), updateProfile);

module.exports = router;
