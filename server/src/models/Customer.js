const mongoose = require('mongoose');

const phoneSchema = new mongoose.Schema(
  { raw: String, e164: String, display: String, type: { type: String }, valid: Boolean, note: String },
  { _id: false },
);

/**
 * A policy holder. Customers who share a groupCode are one family or business
 * group (the "GROUP CODE" column in the old register).
 */
const customerSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    title: { type: String, trim: true },
    // Upper-case name without punctuation, used for matching and de-duplication
    nameKey: { type: String, index: true },
    phone: { type: String, trim: true, default: '' }, // main number, shown in lists
    phones: [phoneSchema], // every number we hold, parsed and checked
    email: { type: String, trim: true, lowercase: true },
    dob: Date,
    address: { type: String, trim: true },
    groupCode: { type: String, trim: true, uppercase: true, index: true },
    isBusiness: { type: Boolean, default: false },
    referrerCode: { type: String, trim: true },
    agency: { type: String, trim: true },
    notes: String,
    flags: [String],
    mergedInto: { type: mongoose.Schema.Types.ObjectId, ref: 'Customer' },
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  },
  { timestamps: true },
);

customerSchema.index({ name: 'text', phone: 'text', email: 'text' });
customerSchema.index({ groupCode: 1, nameKey: 1 });

module.exports = mongoose.model('Customer', customerSchema);
