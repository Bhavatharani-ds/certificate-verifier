const mongoose = require('mongoose');

const VERIFICATION_RESULTS = ['VERIFIED', 'INVALID', 'REVOKED', 'PENDING'];

const verificationLogSchema = new mongoose.Schema(
  {
    verificationId: { type: String, required: true, unique: true, index: true },
    certificateId: { type: String, required: true, index: true },
    registrationNumber: { type: String, default: null, uppercase: true, trim: true },
    companyId: { type: String, required: true, index: true },
    companyName: { type: String, default: '' },
    verificationResult: {
      type: String,
      enum: VERIFICATION_RESULTS,
      required: true,
      index: true,
    },
    hashChecked: { type: Boolean, default: false },
    submittedFileHash: { type: String, default: null },
    IPAddress: { type: String, default: '' },
    timestamp: { type: Date, default: Date.now, index: true },
  },
  { versionKey: false }
);

module.exports = {
  VerificationLog: mongoose.model('VerificationLog', verificationLogSchema),
  VERIFICATION_RESULTS,
};
