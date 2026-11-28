const mongoose = require('mongoose');

const POLICY_STATUSES = ['active', 'lapsed', 'cancelled', 'superseded'];

const policySchema = new mongoose.Schema(
  {
    customer: { type: mongoose.Schema.Types.ObjectId, ref: 'Customer', required: true, index: true },
    family: { type: mongoose.Schema.Types.ObjectId, ref: 'Family', index: true },
    product: { type: mongoose.Schema.Types.ObjectId, ref: 'Product' },
    productRaw: String,
    line: { type: String, index: true },
    tier: String,
    insurer: { type: mongoose.Schema.Types.ObjectId, ref: 'Insurer', index: true },
    insurerRaw: String,
    insurerMatch: { type: String, enum: ['exact', 'fuzzy', 'unmapped', 'blank', 'manual'], default: 'manual' },
    vehicle: { type: String, uppercase: true, trim: true },
    premium: Number, // AUD, latest known annual premium
    lastRenewalMonth: Date,
    status: { type: String, enum: POLICY_STATUSES, default: 'active', index: true },
    remarks: [String],
    flags: [String],
    // Stable key so re-importing the same register updates instead of duplicating
    importKey: { type: String, index: { unique: true, sparse: true } },
    source: { batch: { type: mongoose.Schema.Types.ObjectId, ref: 'ImportBatch' }, sheet: String, row: Number },
  },
  { timestamps: true },
);

module.exports = mongoose.model('Policy', policySchema);
module.exports.POLICY_STATUSES = POLICY_STATUSES;
