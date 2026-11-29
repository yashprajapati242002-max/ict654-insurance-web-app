const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const { ROLES } = require('../constants');

const userSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    passwordHash: { type: String, select: false },
    role: { type: String, enum: ROLES, default: 'renewal_employee' },
    isActive: { type: Boolean, default: true },
    phone: { type: String, trim: true },
    // Names this person appears under in the old Excel "GIVEN TO" column
    registerAliases: [{ type: String, uppercase: true, trim: true }],
    failedLogins: { type: Number, default: 0, select: false },
    lockUntil: { type: Date, select: false },
    lastLogin: Date,
  },
  { timestamps: true },
);

userSchema.methods.setPassword = async function setPassword(password) {
  this.passwordHash = await bcrypt.hash(password, 12);
};

userSchema.methods.checkPassword = function checkPassword(password) {
  if (!this.passwordHash) return false;
  return bcrypt.compare(password, this.passwordHash);
};

userSchema.methods.isLocked = function isLocked() {
  return Boolean(this.lockUntil && this.lockUntil > new Date());
};

userSchema.methods.toSafeJSON = function toSafeJSON() {
  return {
    _id: this._id,
    id: this._id,
    name: this.name,
    email: this.email,
    role: this.role,
    isActive: this.isActive,
    phone: this.phone,
    registerAliases: this.registerAliases,
    lastLogin: this.lastLogin,
    createdAt: this.createdAt,
  };
};

userSchema.set('toJSON', {
  transform: (doc, ret) => {
    delete ret.passwordHash;
    delete ret.failedLogins;
    delete ret.lockUntil;
    return ret;
  },
});

/** Password rule: at least 10 characters with a letter and a number. */
userSchema.statics.isStrongPassword = (pw) => typeof pw === 'string' && pw.length >= 10 && /[A-Za-z]/.test(pw) && /\d/.test(pw);

module.exports = mongoose.model('User', userSchema);
module.exports.ROLES = ROLES;
