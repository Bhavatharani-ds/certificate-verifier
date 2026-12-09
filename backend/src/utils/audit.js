const { supabase } = require('../config/supabase');
const { generateEntityId } = require('./crypto');

function extractClientIp(req) {
  if (!req) return 'SYSTEM';
  const forwarded = req.headers['x-forwarded-for'];
  if (typeof forwarded === 'string' && forwarded.length > 0) {
    return forwarded.split(',')[0].trim();
  }
  return req.ip || req.socket?.remoteAddress || 'UNKNOWN';
}

async function recordAuditLog({
  req = null,
  userId = 'ANONYMOUS',
  actorRole = 'SYSTEM',
  action,
  certificateId = null,
  targetId = null,
  actionDescription,
  metadata = {},
}) {
  try {
    const logId = await generateEntityId('LOG', 'AUDIT_LOG');
    const { error } = await supabase.from('audit_logs').insert({
      logId,
      userId,
      actorRole,
      action,
      certificateId,
      targetId,
      timestamp: new Date().toISOString(),
      IPAddress: extractClientIp(req),
      actionDescription,
      metadata,
    });
    if (error) {
      console.error('[SCVP AUDIT ERROR] Failed to record audit log:', error.message);
    }
  } catch (err) {
    console.error('[SCVP AUDIT ERROR] Failed to record audit log:', err.message);
  }
}

module.exports = {
  recordAuditLog,
  extractClientIp,
};
