const mongoose = require('mongoose');

const RENEWAL_STATUSES = ['upcoming', 'contacted', 'quoted', 'renewed', 'lapsed'];
const OPEN_STATUSES = ['upcoming', 'contacted', 'quoted'];

const historySchema = new mongoose.Schema(
  {
    at: { type: Date, default: Date.now },
    by: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    byName: String,
    action: String,
    from: String,
    to: String,
    note: String,
  },
  { _id: false },
);

const renewalSchema = new mongoose.Schema(
  {
    policy: { type: mongoose.Schema.Types.ObjectId, ref: 'Policy', required: true, index: true },
    customer: { type: mongoose.Schema.Types.ObjectId, ref: 'Customer', required: true, index: true },
    family: { type: mongoose.Schema.Types.ObjectId, ref: 'Family' },
    dueDate: { type: Date, required: true, index: true },
    status: { type: String, enum: RENEWAL_STATUSES, default: 'upcoming', index: true },
    assignedTo: { type: mongoose.Schema.Types.ObjectId, ref: 'User', index: true },
    // Register name when no staff account matches yet
    assignedToName: String,
    assignedDate: Date,
    premium: Number, // expected premium for this renewal (AUD)
    previousPremium: Number,
    remindersDone: [Number], // e.g. [30, 14]
    history: [historySchema],
    flags: [String],
  },
  { timestamps: true },
);

renewalSchema.index({ status: 1, dueDate: 1 });

renewalSchema.virtual('isOpen').get(function isOpen() {
  return OPEN_STATUSES.includes(this.status);
});

module.exports = mongoose.model('Renewal', renewalSchema);
module.exports.RENEWAL_STATUSES = RENEWAL_STATUSES;
module.exports.OPEN_STATUSES = OPEN_STATUSES;
