const mongoose = require('mongoose');

const studentSchema = new mongoose.Schema(
  {
    studentId: { type: String, required: true, unique: true, index: true },
    registrationNumber: {
      type: String,
      required: true,
      unique: true,
      uppercase: true,
      trim: true,
      index: true,
    },
    fullName: { type: String, required: true, trim: true, maxlength: 120 },
    dateOfBirth: { type: Date, required: true },
    department: { type: String, required: true, trim: true },
    course: { type: String, required: true, trim: true },
    institutionId: { type: String, required: true, index: true },
    universityId: { type: String, required: true, index: true },
    admissionYear: { type: Number, required: true },
    graduationYear: { type: Number, required: true },
    email: {
      type: String,
      required: true,
      lowercase: true,
      trim: true,
    },
    mobileNumber: { type: String, required: true, trim: true },
    isDemoStudent: { type: Boolean, default: false },
  },
  {
    timestamps: { createdAt: 'createdAt', updatedAt: 'updatedAt' },
  }
);

module.exports = mongoose.model('Student', studentSchema);
