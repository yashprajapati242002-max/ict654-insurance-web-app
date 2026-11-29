const mongoose = require('mongoose');

const importBatchSchema = new mongoose.Schema(
  {
    fileName: String,
    uploadedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    uploadedByName: String,
    summary: mongoose.Schema.Types.Mixed,
    issues: [{ _id: false, sheet: String, row: Number, field: String, message: String, level: String }],
  },
  { timestamps: true },
);

module.exports = mongoose.model('ImportBatch', importBatchSchema);
