const mongoose = require('mongoose');
const { POLICY_TYPES, COMPANIES, POLICY_STATUSES, RENEWAL_STATUSES } = require('../constants');

const documentSchema = new mongoose.Schema(
  { name: { type: String, required: true }, url: { type: String, required: true }, fileId: String, uploadedAt: { type: Date, default: Date.now } },
  { _id: true },
);

const historySchema = new mongoose.Schema(
  { at: { type: Date, default: Date.now }, byName: String, action: String, note: String },
  { _id: false },
);

const policySchema = new mongoose.Schema(
  {
    customerId: { type: mongoose.Schema.Types.ObjectId, ref: 'Customer', required: true },
    type: { type: String, enum: POLICY_TYPES, required: true },
    company: { type: String, required: true, trim: true }, // insurer brand, see COMPANIES
    policyNumber: { type: String, required: true, trim: true },
    productName: { type: String, trim: true }, // e.g. "Hospital & Extras"
    tier: String, // Gold / Silver / Bronze / Basic when the register says so
    vehicleNumber: { type: String, trim: true, uppercase: true },
    agentName: { type: String, trim: true },
    code: { type: String, trim: true },
    agency: { type: String, trim: true },
    extraBusiness: { type: String, trim: true },
    premium: { type: Number, required: true, min: 0 }, // AUD per year
    startDate: { type: Date, required: true },
    endDate: { type: Date, required: true },
    sumInsured: Number,
    pdfUrl: String,
    documents: { type: [documentSchema], default: [] },
    status: { type: String, enum: POLICY_STATUSES, default: 'active' },
    renewalReminderSent: { type: Boolean, default: false },
    twoDayAlertSent: { type: Boolean, default: false },
    renewalStatus: { type: String, enum: RENEWAL_STATUSES, default: 'pending' },
    renewalNote: { type: String, default: '' },
    // Who in the team owns this renewal (GIVEN TO / GIVEN DATE in the register)
    assignedTo: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    assignedToName: String,
    assignedDate: Date,
    renewalHistory: { type: [historySchema], default: [] },
    notes: String,
    // Data-quality trail from the Excel import
    insurerRaw: String,
    insurerMatch: { type: String, enum: ['exact', 'fuzzy', 'unmapped', 'blank', 'manual'], default: 'manual' },
    productRaw: String,
    remarks: [String],
    flags: [String],
    importKey: { type: String, index: { unique: true, sparse: true } },
    source: { batch: { type: mongoose.Schema.Types.ObjectId, ref: 'ImportBatch' }, sheet: String, row: Number },
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  },
  { timestamps: true },
);

policySchema.index({ customerId: 1 });
policySchema.index({ endDate: 1 });
policySchema.index({ policyNumber: 1 });
policySchema.index({ status: 1, endDate: 1 });
policySchema.index({ type: 1 });

module.exports = mongoose.model('Policy', policySchema);
module.exports.POLICY_TYPES = POLICY_TYPES;
module.exports.COMPANIES = COMPANIES;
