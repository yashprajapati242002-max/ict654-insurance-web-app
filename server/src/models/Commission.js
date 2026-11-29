const mongoose = require('mongoose');

const commissionSchema = new mongoose.Schema(
  {
    policyId: { type: mongoose.Schema.Types.ObjectId, ref: 'Policy', required: true },
    customerId: { type: mongoose.Schema.Types.ObjectId, ref: 'Customer', required: true },
    // Copy of the policy so the entry stays readable if the policy changes
    policyNumber: { type: String, required: true },
    policyType: String,
    policyPremium: Number,
    policyStart: Date,
    policyEnd: Date,
    company: { type: String, required: true },
    customerName: String,
    customerPhone: String,
    commissionType: { type: String, enum: ['agent', 'ado', 'contest', 'standard'], required: true },
    contestId: { type: mongoose.Schema.Types.ObjectId, ref: 'Contest', default: null },
    agentName: { type: String, default: '' },
    percent: { type: Number, default: 0 },
    amount: { type: Number, default: 0 },
    status: { type: String, enum: ['pending', 'paid'], default: 'pending' },
    paidDate: Date,
    notes: { type: String, default: '' },
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  },
  { timestamps: true },
);

module.exports = mongoose.model('Commission', commissionSchema);
