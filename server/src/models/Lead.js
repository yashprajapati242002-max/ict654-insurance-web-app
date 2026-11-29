const mongoose = require('mongoose');

const RULES = ['RENEWAL_DUE', 'CROSS_SELL_GAP', 'LAPSED', 'FAMILY_UPSELL'];
const LEAD_STATUSES = ['new', 'assigned', 'contacted', 'won', 'lost', 'closed'];
const OUTCOMES = ['interested', 'quoted', 'sold', 'not_interested', 'no_answer', 'wrong_number', 'do_not_contact', 'no_longer_applies'];

/**
 * A sales opportunity found in our own data (backlog B10-B12). Leads are shown
 * to staff only; PolicyNest never contacts anyone automatically.
 */
const leadSchema = new mongoose.Schema(
  {
    customer: { type: mongoose.Schema.Types.ObjectId, ref: 'Customer', required: true, index: true },
    groupCode: String,
    rule: { type: String, enum: RULES, required: true, index: true },
    ruleKey: { type: String, required: true },
    title: { type: String, required: true },
    reasons: [String],
    policy: { type: mongoose.Schema.Types.ObjectId, ref: 'Policy' },
    suggestedLine: String, // suggested policy type
    score: { type: Number, min: 0, max: 100, index: true },
    scoreBreakdown: [{ _id: false, factor: String, points: Number, reason: String }],
    // Marketing leads need recorded consent before anyone calls (Spam Act 2003 / DNCR)
    requiresConsent: { type: Boolean, default: true },
    status: { type: String, enum: LEAD_STATUSES, default: 'new', index: true },
    assignedTo: { type: mongoose.Schema.Types.ObjectId, ref: 'User', index: true },
    outcome: { result: { type: String, enum: OUTCOMES }, note: String, at: Date, by: { type: mongoose.Schema.Types.ObjectId, ref: 'User' } },
    activity: [{ _id: false, at: { type: Date, default: Date.now }, byName: String, action: String, note: String }],
    lastGeneratedAt: Date,
  },
  { timestamps: true },
);

leadSchema.index({ rule: 1, ruleKey: 1 }, { unique: true });

module.exports = mongoose.model('Lead', leadSchema);
Object.assign(module.exports, { RULES, LEAD_STATUSES, OUTCOMES, OPEN_LEAD_STATUSES: ['new', 'assigned'] });
