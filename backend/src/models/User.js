const mongoose = require('mongoose');

const ROLES = [
  'SUPER_ADMIN',
  'COLLEGE_ADMIN',
  'UNIVERSITY_ADMIN',
  'STUDENT',
  'COMPANY',
];

const ACCOUNT_STATUSES = ['ACTIVE', 'SUSPENDED', 'PENDING', 'LOCKED'];

const userSchema = new mongoose.Schema(
  {
    userId: { type: String, required: true, unique: true, index: true },
    fullName: { type: String, required: true, trim: true, maxlength: 120 },
    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
      index: true,
    },
    registrationNumber: {
      type: String,
      trim: true,
      uppercase: true,
      sparse: true,
      index: true,
    },
    passwordHash: { type: String, required: true, select: false },
    role: { type: String, enum: ROLES, required: true, index: true },
    institutionId: { type: String, default: null, index: true },
    companyName: { type: String, trim: true, default: null },
    accountStatus: {
      type: String,
      enum: ACCOUNT_STATUSES,
      default: 'ACTIVE',
      index: true,
    },
    mustChangePassword: { type: Boolean, default: false },
    failedLoginAttempts: { type: Number, default: 0 },
    lockUntil: { type: Date, default: null },
    lastLoginAt: { type: Date, default: null },
    resetPasswordTokenHash: { type: String, default: null, select: false },
    resetPasswordExpiresAt: { type: Date, default: null, select: false },
    isDemoAccount: { type: Boolean, default: false },
  },
  {
    timestamps: { createdAt: 'createdAt', updatedAt: 'updatedAt' },
  }
);

userSchema.methods.isLocked = function isLocked() {
  return Boolean(this.lockUntil && this.lockUntil.getTime() > Date.now());
};

module.exports = {
  User: mongoose.model('User', userSchema),
  ROLES,
  ACCOUNT_STATUSES,
};
