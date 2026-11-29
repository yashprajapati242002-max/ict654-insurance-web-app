const mongoose = require('mongoose');

const activitySchema = new mongoose.Schema(
  { time: { type: String, default: '' }, action: { type: String, required: true }, note: { type: String, default: '' } },
  { _id: true, timestamps: { createdAt: true, updatedAt: false } },
);

const dailyLogSchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    date: { type: String, required: true }, // YYYY-MM-DD, Sydney time
    callsAttended: { type: Number, default: 0 },
    activities: { type: [activitySchema], default: [] },
  },
  { timestamps: true },
);

dailyLogSchema.index({ userId: 1, date: 1 }, { unique: true });

module.exports = mongoose.model('DailyLog', dailyLogSchema);
