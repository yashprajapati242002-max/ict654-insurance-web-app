const mongoose = require('mongoose');

/** Who viewed or changed what, and when (backlog B15). Entries are never edited. */
const auditLogSchema = new mongoose.Schema({
  at: { type: Date, default: Date.now, index: true },
  user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', index: true },
  userName: String,
  action: { type: String, required: true },
  entity: { type: String, index: true },
  entityId: { type: String, index: true },
  summary: String,
  ip: String,
});

module.exports = mongoose.model('AuditLog', auditLogSchema);
