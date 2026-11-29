const mongoose = require('mongoose');

const quotationSchema = new mongoose.Schema(
  {
    policyId: { type: mongoose.Schema.Types.ObjectId, ref: 'Policy', required: true },
    customerId: { type: mongoose.Schema.Types.ObjectId, ref: 'Customer' },
    policyType: { type: String, default: '' },
    company: { type: String, required: true, trim: true },
    premium: { type: Number, default: 0 },
    sumInsured: { type: Number, default: 0 },
    commissionRate: { type: Number, default: 0 }, // %
    commissionAmount: { type: Number, default: 0 }, // calculated
    notes: { type: String, default: '' },
    selected: { type: Boolean, default: false },
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  },
  { timestamps: true },
);

module.exports = mongoose.model('PolicyQuotation', quotationSchema);
