const mongoose = require('mongoose');

const LEAD_STATUSES = ['New', 'Contacted', 'Visit Scheduled', 'Negotiation', 'Closed'];

const leadSchema = new mongoose.Schema(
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
    message: {
      type: String,
      required: [true, 'Inquiry message is required'],
      trim: true,
      maxlength: [1000, 'Message cannot exceed 1000 characters'],
    },
    budget: {
      type: Number,
      required: [true, 'Budget is required'],
      min: [1, 'Budget must be positive'],
    },
    status: {
      type: String,
      enum: LEAD_STATUSES,
      default: 'New',
    },
    notes: {
      type: String,
      trim: true,
      maxlength: 500,
      default: '',
    },
    replies: [
      {
        senderId: {
          type: mongoose.Schema.Types.ObjectId,
          ref: 'User',
          required: true,
        },
        senderName: {
          type: String,
          required: true,
        },
        senderRole: {
          type: String,
          required: true,
        },
        text: {
          type: String,
          required: [true, 'Reply message cannot be empty'],
          trim: true,
          maxlength: [1000, 'Reply cannot exceed 1000 characters'],
        },
        createdAt: {
          type: Date,
          default: Date.now,
        },
      },
    ],
  },
  {
    timestamps: true,
  }
);

leadSchema.index({ sellerId: 1, status: 1 });
leadSchema.index({ assignedAgentId: 1, status: 1 });
leadSchema.index({ channelPartnerId: 1, status: 1 });
leadSchema.index({ buyerId: 1, createdAt: -1 });
leadSchema.index({ propertyId: 1, createdAt: -1 });
leadSchema.index({ createdAt: -1 });

module.exports = {
  Lead: mongoose.model('Lead', leadSchema),
  LEAD_STATUSES,
};
