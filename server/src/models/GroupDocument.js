const mongoose = require('mongoose');

const DEPT_LIST = ['general', 'health', 'motor_2w', 'motor_4w', 'gcv', 'pa', 'life', 'term', 'other'];

const groupDocSchema = new mongoose.Schema(
  {
    groupCode: { type: String, required: true, trim: true, uppercase: true, index: true },
    name: { type: String, required: true, trim: true },
    dept: { type: String, enum: DEPT_LIST, default: 'general' },
    url: { type: String, required: true },
    fileId: String,
    policyId: { type: mongoose.Schema.Types.ObjectId, ref: 'Policy', default: null },
    uploadedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  },
  { timestamps: true },
);

groupDocSchema.index({ groupCode: 1, dept: 1 });

module.exports = mongoose.model('GroupDocument', groupDocSchema);
module.exports.DEPT_LIST = DEPT_LIST;
