const mongoose = require('mongoose');

const INSTITUTION_TYPES = ['COLLEGE', 'UNIVERSITY'];
const APPROVAL_STATUSES = ['PENDING', 'APPROVED', 'REJECTED', 'SUSPENDED'];

const institutionSchema = new mongoose.Schema(
  {
    institutionId: { type: String, required: true, unique: true, index: true },
    institutionName: { type: String, required: true, trim: true, maxlength: 180 },
    institutionType: {
      type: String,
      enum: INSTITUTION_TYPES,
      required: true,
      index: true,
    },
    universityId: { type: String, default: null, index: true },
    universityName: { type: String, trim: true, default: '' },
    accreditationDetails: { type: String, trim: true, default: '' },
    officialEmail: {
      type: String,
      required: true,
      lowercase: true,
      trim: true,
    },
    address: { type: String, trim: true, required: true },
    approvalStatus: {
      type: String,
      enum: APPROVAL_STATUSES,
      default: 'PENDING',
      index: true,
    },
    permissions: {
      canIssueCertificates: { type: Boolean, default: true },
      canModifyCertificates: { type: Boolean, default: true },
      canRevokeCertificates: { type: Boolean, default: true },
      requiresUniversityApproval: { type: Boolean, default: false },
    },
    isDemoInstitution: { type: Boolean, default: false },
  },
  {
    timestamps: { createdAt: 'createdAt', updatedAt: 'updatedAt' },
  }
);

module.exports = {
  Institution: mongoose.model('Institution', institutionSchema),
  INSTITUTION_TYPES,
  APPROVAL_STATUSES,
};
