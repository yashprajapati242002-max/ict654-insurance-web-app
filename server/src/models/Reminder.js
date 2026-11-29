const mongoose = require('mongoose');

/** A staff member's own to-do reminder (for example "call back at 3 pm"). */
const reminderSchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    title: { type: String, required: true, trim: true },
    note: { type: String, default: '' },
    dueDate: { type: String, default: '' }, // YYYY-MM-DD
    dueTime: { type: String, default: '' }, // HH:MM
    customerName: { type: String, default: '' },
    customerPhone: { type: String, default: '' },
    done: { type: Boolean, default: false },
    priority: { type: String, enum: ['low', 'medium', 'high'], default: 'medium' },
  },
  { timestamps: true },
);

module.exports = mongoose.model('Reminder', reminderSchema);
