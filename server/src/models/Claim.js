const mongoose = require('mongoose');

const claimSchema = new mongoose.Schema(
  {
    customerId: { type: mongoose.Schema.Types.ObjectId, ref: 'Customer', required: true },
    policyId: { type: mongoose.Schema.Types.ObjectId, ref: 'Policy', required: true },
    claimType: { type: String, required: true, trim: true },
    dateOfClaim: { type: Date, required: true },
    claimAmount: Number,
    status: { type: String, enum: ['submitted', 'under_review', 'approved', 'rejected', 'settled'], default: 'submitted' },
    notes: [{ text: String, addedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' }, addedAt: { type: Date, default: Date.now } }],
    updatedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  },
  { timestamps: true },
);

module.exports = mongoose.model('Claim', claimSchema);
