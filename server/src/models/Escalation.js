const mongoose = require('mongoose');

const escalationSchema = new mongoose.Schema(
  {
    fromUser: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    fromUserName: { type: String, default: '' },
    toRole: { type: String, enum: ['manager', 'owner', 'all'], default: 'all' },
    type: { type: String, enum: ['not_convinced', 'follow_up', 'renewal_done', 'callback', 'other'], default: 'follow_up' },
    customerName: { type: String, default: '' },
    customerPhone: { type: String, default: '' },
    policyType: { type: String, default: '' },
    note: { type: String, default: '' },
    status: { type: String, enum: ['pending', 'seen', 'resolved'], default: 'pending' },
    resolvedNote: { type: String, default: '' },
    resolvedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
  },
  { timestamps: true },
);

module.exports = mongoose.model('Escalation', escalationSchema);
