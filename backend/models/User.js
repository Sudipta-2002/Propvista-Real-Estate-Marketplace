const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

const ALL_ROLES = [
  'Super Admin',
  'Admin',
  'Individual Owner',
  'Individual Agent',
  'Agency',
  'Channel Partner',
  'Builder',
  'Buyer',
];

const SELLER_ROLES = [
  'Individual Owner',
  'Individual Agent',
  'Agency',
  'Channel Partner',
  'Builder',
];

const AUTO_APPROVED_ROLES = ['Super Admin', 'Admin', 'Buyer'];

const userSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Name is required'],
      trim: true,
      minlength: [2, 'Name must be at least 2 characters'],
      maxlength: [80, 'Name cannot exceed 80 characters'],
    },
    email: {
      type: String,
      required: [true, 'Email is required'],
      unique: true,
      lowercase: true,
      trim: true,
      match: [/^\S+@\S+\.\S+$/, 'Please enter a valid email address'],
    },
    password: {
      type: String,
      required: [true, 'Password is required'],
      minlength: [6, 'Password must be at least 6 characters'],
      select: false,
    },
    phone: {
      type: String,
      required: [true, 'Phone number is required'],
      trim: true,
    },
    role: {
      type: String,
      enum: ALL_ROLES,
      required: [true, 'Role is required'],
      default: 'Buyer',
    },
    approvalStatus: {
      type: String,
      enum: ['Pending', 'Approved', 'Rejected'],
      default: function () {
        return AUTO_APPROVED_ROLES.includes(this.role) ? 'Approved' : 'Pending';
      },
    },
    agencyId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
    companyName: {
      type: String,
      trim: true,
      default: '',
    },
    rejectionReason: {
      type: String,
      trim: true,
      default: '',
    },
  },
  {
    timestamps: true,
  }
);

userSchema.pre('save', async function (next) {
  if (!this.isModified('password')) return next();
  const salt = await bcrypt.genSalt(10);
  this.password = await bcrypt.hash(this.password, salt);
  next();
});

userSchema.methods.matchPassword = async function (enteredPassword) {
  return bcrypt.compare(enteredPassword, this.password);
};

module.exports = {
  User: mongoose.model('User', userSchema),
  ALL_ROLES,
  SELLER_ROLES,
  AUTO_APPROVED_ROLES,
};
