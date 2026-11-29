const express = require('express');
const rateLimit = require('express-rate-limit');
const config = require('../config');
const User = require('../models/User');
const { signToken, requireAuth } = require('../middleware/auth');
const { audit } = require('../middleware/audit');
const { HttpError, requireFields } = require('../utils/http');

const router = express.Router();

const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: config.env === 'test' ? 1000 : 20,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  message: { error: 'Too many login attempts from this address, try again later' },
});

function cookieOptions() {
  return { httpOnly: true, sameSite: 'strict', secure: config.cookieSecure, maxAge: 8 * 60 * 60 * 1000, path: '/' };
}

router.post('/login', loginLimiter, async (req, res) => {
  requireFields(req.body, ['email', 'password']);
  const email = String(req.body.email).toLowerCase().trim();
  const user = await User.findOne({ email }).select('+passwordHash +failedLogins +lockUntil');
  const generic = new HttpError(401, 'Email or password is incorrect');
  if (!user || !user.isActive) throw generic;
  if (user.isLocked()) {
    throw new HttpError(423, `Account locked after ${config.maxFailedLogins} failed attempts. Try again in ${config.lockMinutes} minutes or ask an admin.`);
  }
  const ok = await user.checkPassword(String(req.body.password));
  if (!ok) {
    user.failedLogins = (user.failedLogins || 0) + 1;
    if (user.failedLogins >= config.maxFailedLogins) {
      user.lockUntil = new Date(Date.now() + config.lockMinutes * 60 * 1000);
      user.failedLogins = 0;
      await user.save();
      req.user = user;
      await audit(req, 'lockout', 'User', user._id, 'Account locked after repeated failed logins');
      throw new HttpError(423, `Account locked after ${config.maxFailedLogins} failed attempts. Try again in ${config.lockMinutes} minutes or ask an admin.`);
    }
    await user.save();
    throw generic;
  }
  user.failedLogins = 0;
  user.lockUntil = undefined;
  user.lastLogin = new Date();
  await user.save();
  req.user = user;
  await audit(req, 'login', 'User', user._id, 'Logged in');
  const token = signToken(user);
  res.cookie(config.cookieName, token, cookieOptions());
  res.json({ success: true, user: user.toSafeJSON() });
});

router.post('/logout', (req, res) => {
  res.clearCookie(config.cookieName, { ...cookieOptions(), maxAge: undefined });
  res.json({ success: true, message: 'Logged out' });
});

router.get('/me', requireAuth, (req, res) => {
  res.json({ success: true, user: req.user.toSafeJSON() });
});

async function changePassword(req, res) {
  requireFields(req.body, ['currentPassword', 'newPassword']);
  const user = await User.findById(req.user._id).select('+passwordHash');
  if (!(await user.checkPassword(String(req.body.currentPassword)))) throw new HttpError(400, 'Current password is incorrect');
  if (!User.isStrongPassword(req.body.newPassword)) throw new HttpError(400, 'Password must be at least 10 characters and include a letter and a number');
  await user.setPassword(req.body.newPassword);
  await user.save();
  await audit(req, 'update', 'User', user._id, 'Changed own password');
  res.json({ success: true, message: 'Password updated' });
}

router.post('/change-password', requireAuth, changePassword);
router.put('/change-password', requireAuth, changePassword);

module.exports = router;
