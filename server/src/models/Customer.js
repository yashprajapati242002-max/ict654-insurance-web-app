const mongoose = require('mongoose');

const phoneSchema = new mongoose.Schema(
  {
    raw: String,
    e164: String,
    display: String,
    type: { type: String },
    valid: Boolean,
    note: String,
  },
  { _id: false },
);

const customerSchema = new mongoose.Schema(
  {
    family: { type: mongoose.Schema.Types.ObjectId, ref: 'Family', index: true },
    title: { type: String, trim: true },
    fullName: { type: String, required: true, trim: true },
    // Upper-case name without punctuation, used for matching and de-duplication
    nameKey: { type: String, index: true },
    isBusiness: { type: Boolean, default: false },
    phones: [phoneSchema],
    email: { type: String, trim: true, lowercase: true },
    referrerCode: { type: String, trim: true },
    agency: { type: String, trim: true },
    notes: { type: String, trim: true },
    flags: [String],
    mergedInto: { type: mongoose.Schema.Types.ObjectId, ref: 'Customer' },
    active: { type: Boolean, default: true },
  },
  { timestamps: true },
);

customerSchema.index({ fullName: 'text' });
customerSchema.index({ family: 1, nameKey: 1 });

module.exports = mongoose.model('Customer', customerSchema);
