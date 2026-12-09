const mongoose = require('mongoose');

const consentRequestSchema = new mongoose.Schema(
  {
    consentId: { type: String, required: true, unique: true, index: true },
    studentId: { type: String, required: true, index: true },
    registrationNumber: { type: String, required: true, uppercase: true, index: true },
    companyId: { type: String, required: true, index: true },
    companyName: { type: String, required: true },
    purpose: { type: String, trim: true, default: 'Employment Background Verification' },
    status: {
      type: String,
      enum: ['PENDING', 'APPROVED', 'REVOKED', 'REJECTED'],
      default: 'PENDING',
      index: true,
    },
    respondedAt: { type: Date, default: null },
    expiresAt: { type: Date, default: null },
  },
  { timestamps: true }
);

consentRequestSchema.index({ studentId: 1, companyId: 1 }, { unique: true });

module.exports = mongoose.model('ConsentRequest', consentRequestSchema);
