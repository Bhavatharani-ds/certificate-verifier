const mongoose = require('mongoose');

const auditLogSchema = new mongoose.Schema(
  {
    logId: { type: String, required: true, unique: true, index: true },
    userId: { type: String, required: true, index: true },
    actorRole: { type: String, required: true, index: true },
    action: { type: String, required: true, index: true },
    certificateId: { type: String, default: null, index: true },
    targetId: { type: String, default: null },
    timestamp: { type: Date, default: Date.now, index: true },
    IPAddress: { type: String, required: true },
    actionDescription: { type: String, required: true },
    metadata: { type: mongoose.Schema.Types.Mixed, default: {} },
  },
  {
    versionKey: false,
  }
);

function immutableAuditError(next) {
  next(new Error('Audit logs are immutable and cannot be modified or deleted.'));
}

auditLogSchema.pre('updateOne', immutableAuditError);
auditLogSchema.pre('updateMany', immutableAuditError);
auditLogSchema.pre('findOneAndUpdate', immutableAuditError);
auditLogSchema.pre('deleteOne', { document: true, query: true }, immutableAuditError);
auditLogSchema.pre('deleteMany', immutableAuditError);
auditLogSchema.pre('findOneAndDelete', immutableAuditError);

module.exports = mongoose.model('AuditLog', auditLogSchema);
