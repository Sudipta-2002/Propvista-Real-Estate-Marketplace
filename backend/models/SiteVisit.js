const mongoose = require('mongoose');

const VISIT_TIME_SLOTS = [
  '10:00 AM - 11:00 AM',
  '11:30 AM - 12:30 PM',
  '02:00 PM - 03:00 PM',
  '04:00 PM - 05:00 PM',
  '05:30 PM - 06:30 PM',
];

const VISIT_STATUSES = ['Requested', 'Confirmed', 'Completed', 'Cancelled'];

const siteVisitSchema = new mongoose.Schema(
  {
    propertyId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Property',
      required: [true, 'Property ID is required'],
    },
    buyerId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'Buyer ID is required'],
    },
    sellerId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'Seller ID is required'],
    },
    assignedAgentId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
    channelPartnerId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
    partnerCode: {
      type: String,
      trim: true,
      uppercase: true,
      default: null,
    },
    visitDate: {
      type: String,
      required: [true, 'Visit date is required'],
      match: [/^\d{4}-\d{2}-\d{2}$/, 'Visit date must be in YYYY-MM-DD format'],
    },
    timeSlot: {
      type: String,
      enum: VISIT_TIME_SLOTS,
      required: [true, 'Time slot is required'],
    },
    status: {
      type: String,
      enum: VISIT_STATUSES,
      default: 'Requested',
    },
    buyerNotes: {
      type: String,
      trim: true,
      maxlength: 500,
      default: '',
    },
    sellerNotes: {
      type: String,
      trim: true,
      maxlength: 500,
      default: '',
    },
  },
  {
    timestamps: true,
  }
);

siteVisitSchema.index({ propertyId: 1, visitDate: 1, timeSlot: 1, status: 1 });
siteVisitSchema.index({ assignedAgentId: 1, visitDate: 1, timeSlot: 1, status: 1 });
siteVisitSchema.index({ channelPartnerId: 1, visitDate: 1, timeSlot: 1, status: 1 });
siteVisitSchema.index({ buyerId: 1, visitDate: 1, createdAt: -1 });
siteVisitSchema.index({ sellerId: 1, visitDate: 1, createdAt: -1 });

module.exports = {
  SiteVisit: mongoose.model('SiteVisit', siteVisitSchema),
  VISIT_TIME_SLOTS,
  VISIT_STATUSES,
};
