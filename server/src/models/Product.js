const mongoose = require('mongoose');
const { LINES } = require('./Insurer');

const productSchema = new mongoose.Schema(
  {
    code: { type: String, required: true, unique: true, uppercase: true, trim: true },
    name: { type: String, required: true, trim: true },
    line: { type: String, enum: LINES, required: true },
    // Cleaned Dept labels mapped by an admin
    aliases: [{ type: String, uppercase: true, trim: true }],
    active: { type: Boolean, default: true },
  },
  { timestamps: true },
);

module.exports = mongoose.model('Product', productSchema);
