const mongoose = require('mongoose');

const LINES = ['HEALTH', 'MOTOR', 'LIFE_PA', 'SME', 'HOME'];

const insurerSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, unique: true, trim: true },
    legalName: { type: String, trim: true },
    lines: [{ type: String, enum: LINES }],
    // Spellings seen in the register, upper case
    aliases: [{ type: String, uppercase: true, trim: true }],
    website: { type: String, trim: true },
    contactPhone: { type: String, trim: true },
    active: { type: Boolean, default: true },
  },
  { timestamps: true },
);

module.exports = mongoose.model('Insurer', insurerSchema);
module.exports.LINES = LINES;
