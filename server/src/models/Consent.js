const mongoose = require('mongoose');

const CHANNELS = ['phone', 'sms', 'email'];

/**
 * Marketing consent records (Spam Act 2003, backlog B13). Records are only
 * added, never edited: the latest record per customer and channel is the
 * current state, so the full history stays as evidence.
 */
const consentSchema = new mongoose.Schema({
  customer: { type: mongoose.Schema.Types.ObjectId, ref: 'Customer', required: true, index: true },
  channel: { type: String, enum: CHANNELS, required: true },
  status: { type: String, enum: ['granted', 'withdrawn'], required: true },
  source: { type: String, trim: true }, // e.g. "Verbal, renewal call", "Signed form"
  note: String,
  recordedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  recordedByName: String,
  at: { type: Date, default: Date.now },
});

consentSchema.index({ customer: 1, channel: 1, at: -1 });

/** Current consent per channel for many customers: Map(customerId -> { phone, sms, email }) */
consentSchema.statics.currentFor = async function currentFor(customerIds) {
  const records = await this.find({ customer: { $in: customerIds } }).sort({ at: 1, _id: 1 }).lean();
  const map = new Map();
  for (const r of records) {
    const key = String(r.customer);
    if (!map.has(key)) map.set(key, {});
    map.get(key)[r.channel] = r.status;
  }
  return map;
};

module.exports = mongoose.model('Consent', consentSchema);
module.exports.CHANNELS = CHANNELS;
