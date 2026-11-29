const mongoose = require('mongoose');
const { PAYMENT_MODES } = require('../constants');

const collectionSchema = new mongoose.Schema(
  {
    customerId: { type: mongoose.Schema.Types.ObjectId, ref: 'Customer', required: true },
    policyId: { type: mongoose.Schema.Types.ObjectId, ref: 'Policy', required: true },
    amount: { type: Number, required: true, min: 0 },
    dueAmount: Number,
    mode: { type: String, enum: PAYMENT_MODES, required: true },
    date: { type: Date, required: true, default: Date.now },
    status: { type: String, enum: ['pending', 'received', 'partial', 'overdue'], default: 'pending' },
    reference: { type: String, trim: true },
    collectedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    notes: String,
  },
  { timestamps: true },
);

module.exports = mongoose.model('Collection', collectionSchema);
