const mongoose = require('mongoose');
const { SELLER_ROLES } = require('./User');

const LISTING_TYPES = ['Sale', 'Rent'];
const CATEGORIES = ['Residential', 'Commercial', 'Plot'];
const PROPERTY_TYPES = ['Flat', 'Villa', 'Office', 'Shop', 'Land'];

const propertySchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: [true, 'Property title is required'],
      trim: true,
      maxlength: [140, 'Title cannot exceed 140 characters'],
    },
    description: {
      type: String,
      required: [true, 'Description is required'],
      trim: true,
      maxlength: [3000, 'Description cannot exceed 3000 characters'],
    },
    price: {
      type: Number,
      required: [true, 'Price is required'],
      min: [1, 'Price must be greater than zero'],
    },
    listingType: {
      type: String,
      enum: LISTING_TYPES,
      required: [true, 'Listing type (Sale or Rent) is required'],
    },
    category: {
      type: String,
      enum: CATEGORIES,
      required: [true, 'Category is required'],
    },
    propertyType: {
      type: String,
      enum: PROPERTY_TYPES,
      required: [true, 'Property type is required'],
    },
    location: {
      city: {
        type: String,
        required: [true, 'City is required'],
        trim: true,
      },
      area: {
        type: String,
        required: [true, 'Area / Locality is required'],
        trim: true,
      },
      address: {
        type: String,
        trim: true,
        default: '',
      },
    },
    bedrooms: {
      type: Number,
      min: 0,
      default: 0,
    },
    bathrooms: {
      type: Number,
      min: 0,
      default: 0,
    },
    areaSqFt: {
      type: Number,
      min: 0,
      default: 0,
    },
    amenities: {
      type: [String],
      default: [],
    },
    keyHighlights: {
      type: [String],
      default: [],
    },
    images: {
      type: [String],
      validate: {
        validator: function (arr) {
          if (!Array.isArray(arr) || arr.length === 0) return false;
          // Reject base64 data URIs strictly; require valid http/https URLs
          return arr.every((url) => typeof url === 'string' && /^https?:\/\/.+/.test(url));
        },
        message: 'At least one valid HTTP/HTTPS image URL (e.g., Cloudinary URL) is required; base64 images are not allowed.',
      },
    },
    sellerId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'Seller ID is required'],
    },
    sellerType: {
      type: String,
      enum: SELLER_ROLES,
      required: [true, 'Seller type is required'],
    },
    agencyId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
    assignedAgentId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
    approvalStatus: {
      type: String,
      enum: ['Pending', 'Approved', 'Rejected'],
      default: 'Pending',
    },
    rejectionReason: {
      type: String,
      trim: true,
      default: '',
    },
    averageRating: {
      type: Number,
      default: 0,
      min: 0,
      max: 5,
    },
    reviewCount: {
      type: Number,
      default: 0,
      min: 0,
    },
  },
  {
    timestamps: true,
  }
);

propertySchema.index({ approvalStatus: 1, createdAt: -1 });
propertySchema.index({ sellerType: 1, approvalStatus: 1, createdAt: -1 });
propertySchema.index({ sellerId: 1, createdAt: -1 });
propertySchema.index({ agencyId: 1, createdAt: -1 });
propertySchema.index({ assignedAgentId: 1, createdAt: -1 });
propertySchema.index({ approvalStatus: 1, category: 1, propertyType: 1, listingType: 1, price: 1 });
propertySchema.index({ 'location.city': 'text', 'location.area': 'text', title: 'text' });

module.exports = {
  Property: mongoose.model('Property', propertySchema),
  LISTING_TYPES,
  CATEGORIES,
  PROPERTY_TYPES,
};
