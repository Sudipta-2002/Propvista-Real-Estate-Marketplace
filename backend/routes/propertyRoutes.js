const express = require('express');
const {
  getPublicProperties,
  getPropertyById,
  getRelatedProperties,
  getMyProperties,
  createProperty,
  updateProperty,
  deleteProperty,
} = require('../controllers/propertyController');
const { protect } = require('../middleware/authMiddleware');
const { authorizeRoles, requireApprovedSeller } = require('../middleware/roleMiddleware');
const { uploadPropertyImages } = require('../middleware/uploadMiddleware');
const { SELLER_ROLES } = require('../models/User');

const router = express.Router();

router.get('/', getPublicProperties);
router.get('/my/listings', protect, authorizeRoles(...SELLER_ROLES), getMyProperties);
router.get('/:id/related', getRelatedProperties);
router.get('/:id', getPropertyById);

router.post(
  '/',
  protect,
  authorizeRoles(...SELLER_ROLES),
  requireApprovedSeller,
  uploadPropertyImages.array('images', 6),
  createProperty
);

router.put(
  '/:id',
  protect,
  authorizeRoles(...SELLER_ROLES, 'Admin', 'Super Admin'),
  requireApprovedSeller,
  uploadPropertyImages.array('images', 6),
  updateProperty
);

router.delete(
  '/:id',
  protect,
  authorizeRoles(...SELLER_ROLES, 'Admin', 'Super Admin'),
  requireApprovedSeller,
  deleteProperty
);

module.exports = router;
