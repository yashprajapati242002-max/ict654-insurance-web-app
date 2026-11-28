const mongoose = require('mongoose');

/** A family / group: the register's GROUP CODE links related customers and policies. */
const familySchema = new mongoose.Schema(
  {
    code: { type: String, required: true, unique: true, uppercase: true, trim: true },
    name: { type: String, trim: true },
    notes: { type: String, trim: true },
  },
  { timestamps: true },
);

module.exports = mongoose.model('Family', familySchema);
