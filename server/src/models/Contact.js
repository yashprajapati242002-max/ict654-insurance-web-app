const mongoose = require('mongoose');

/** Enquiry sent from the public website's contact form. */
const contactSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 120 },
    phone: { type: String, required: true, trim: true, maxlength: 40 },
    email: { type: String, trim: true, lowercase: true, maxlength: 200 },
    policyType: { type: String, trim: true, maxlength: 60 },
    message: { type: String, required: true, maxlength: 2000 },
    // Spam Act 2003: we only send marketing if the person ticked the box
    marketingConsent: { type: Boolean, default: false },
    status: { type: String, enum: ['new', 'contacted', 'closed'], default: 'new' },
  },
  { timestamps: true },
);

module.exports = mongoose.model('Contact', contactSchema);
