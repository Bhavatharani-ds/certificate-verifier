const mongoose = require('mongoose');

const supportTicketSchema = new mongoose.Schema(
  {
    ticketId: { type: String, required: true, unique: true },
    fullName: { type: String, required: true, trim: true, maxlength: 120 },
    email: { type: String, required: true, lowercase: true, trim: true },
    organization: { type: String, trim: true, default: '' },
    category: {
      type: String,
      enum: ['VERIFICATION_ISSUE', 'INSTITUTION_ONBOARDING', 'ACCOUNT_SUPPORT', 'SECURITY_REPORT', 'GENERAL'],
      default: 'GENERAL',
    },
    subject: { type: String, required: true, trim: true, maxlength: 200 },
    message: { type: String, required: true, trim: true, maxlength: 2000 },
    status: { type: String, enum: ['OPEN', 'IN_REVIEW', 'RESOLVED'], default: 'OPEN' },
  },
  { timestamps: true }
);

module.exports = mongoose.model('SupportTicket', supportTicketSchema);
