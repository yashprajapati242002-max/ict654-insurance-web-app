const mongoose = require('mongoose');

const contestSchema = new mongoose.Schema(
  {
    name: { type: String, required: true },
    description: { type: String, default: '' },
    startDate: Date,
    endDate: Date,
    status: { type: String, enum: ['active', 'completed'], default: 'active' },
    targetPremium: { type: Number, default: 0 },
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  },
  { timestamps: true },
);

module.exports = mongoose.model('Contest', contestSchema);
