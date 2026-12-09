const mongoose = require('mongoose');

const CERTIFICATE_TYPES = [
  'Degree Certificate',
  'Provisional Certificate',
  'Semester Marksheet',
  'Consolidated Marksheet',
  'Transfer Certificate',
  'Bonafide Certificate',
  'Migration Certificate',
];

const CERTIFICATE_STATUSES = ['VERIFIED', 'PENDING', 'REVOKED'];

const versionHistorySchema = new mongoose.Schema(
  {
    versionNumber: { type: Number, required: true },
    originalFileHash: { type: String, required: true },
    fileStorageReference: { type: String, required: true },
    originalFileName: { type: String, required: true },
    mimeType: { type: String, required: true },
    fileSize: { type: Number, required: true },
    uploadedBy: { type: String, required: true },
    uploadedAt: { type: Date, required: true },
    certificateStatus: { type: String, enum: CERTIFICATE_STATUSES, required: true },
    changeReason: { type: String, default: '' },
  },
  { _id: false }
);

const certificateSchema = new mongoose.Schema(
  {
    certificateId: { type: String, required: true, unique: true, index: true },
    studentId: { type: String, required: true, index: true },
    registrationNumber: {
      type: String,
      required: true,
      uppercase: true,
      trim: true,
      index: true,
    },
    certificateType: {
      type: String,
      enum: CERTIFICATE_TYPES,
      required: true,
    },
    institutionId: { type: String, required: true, index: true },
    universityId: { type: String, required: true, index: true },
    originalFileHash: {
      type: String,
      required: true,
      match: /^[a-f0-9]{64}$/,
      index: true,
    },
    fileStorageReference: { type: String, required: true, select: false },
    originalFileName: { type: String, required: true },
    mimeType: { type: String, required: true },
    fileSize: { type: Number, required: true },
    issueDate: { type: Date, required: true },
    uploadDate: { type: Date, default: Date.now },
    certificateStatus: {
      type: String,
      enum: CERTIFICATE_STATUSES,
      default: 'PENDING',
      index: true,
    },
    versionNumber: { type: Number, default: 1, min: 1 },
    uploadedBy: { type: String, required: true },
    verifiedBy: { type: String, default: null },
    verifiedAt: { type: Date, default: null },
    revocationReason: { type: String, default: null },
    revokedBy: { type: String, default: null },
    revokedAt: { type: Date, default: null },
    versionHistory: { type: [versionHistorySchema], default: [] },
    isDemoRecord: { type: Boolean, default: false },
  },
  {
    timestamps: { createdAt: 'createdAt', updatedAt: 'updatedAt' },
  }
);

// Prevent hard deletion of official certificates via Mongoose middleware
function blockDeletion(next) {
  next(new Error('Official certificate records cannot be deleted. Revoke the certificate instead.'));
}

certificateSchema.pre('deleteOne', { document: true, query: true }, blockDeletion);
certificateSchema.pre('deleteMany', blockDeletion);
certificateSchema.pre('findOneAndDelete', blockDeletion);
certificateSchema.pre('findByIdAndDelete', blockDeletion);

module.exports = {
  Certificate: mongoose.model('Certificate', certificateSchema),
  CERTIFICATE_TYPES,
  CERTIFICATE_STATUSES,
};
