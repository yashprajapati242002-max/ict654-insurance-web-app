const mongoose = require('mongoose');

/**
 * Uploaded policy documents (PDF or image), kept in MongoDB so the app needs
 * no outside file service. Files are only served to logged-in staff.
 */
const storedFileSchema = new mongoose.Schema(
  {
    name: { type: String, required: true },
    mimeType: { type: String, required: true },
    size: Number,
    data: { type: Buffer, required: true },
    uploadedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  },
  { timestamps: true },
);

module.exports = mongoose.model('StoredFile', storedFileSchema);
