const AuditLog = require('../models/AuditLog');

/**
 * Record an audit entry. Never throws: a failed audit write is logged but must
 * not break the request the user made.
 */
async function audit(req, action, entity, entityId, summary) {
  try {
    await AuditLog.create({
      user: req.user ? req.user._id : undefined,
      userName: req.user ? req.user.name : undefined,
      action,
      entity,
      entityId: entityId ? String(entityId) : undefined,
      summary,
      ip: req.ip,
    });
  } catch (err) {
    // eslint-disable-next-line no-console
    console.error('audit write failed', err.message);
  }
}

module.exports = { audit };
