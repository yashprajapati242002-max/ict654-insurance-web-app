const express = require('express');
const User = require('../models/User');
const { requireRole } = require('../middleware/auth');
const { audit } = require('../middleware/audit');
const { HttpError, pick, requireFields, assertId } = require('../utils/http');
const { ROLES } = require('../constants');

const router = express.Router();
const WEAK = 'Password must be at least 10 characters and include a letter and a number';

/** Active team members, for assigning work (any logged-in user). */
router.get('/team', async (req, res) => {
  const users = await User.find({ isActive: true }).sort({ name: 1 });
  res.json({ success: true, data: users.map((u) => u.toSafeJSON()) });
});

router.use(requireRole('owner'));

router.get('/', async (req, res) => {
  const users = await User.find().sort({ createdAt: -1 });
  res.json({ success: true, data: users.map((u) => u.toSafeJSON()) });
});

router.post('/', async (req, res) => {
  requireFields(req.body, ['name', 'email', 'password']);
  if (!User.isStrongPassword(req.body.password)) throw new HttpError(400, WEAK);
  if (req.body.role && !ROLES.includes(req.body.role)) throw new HttpError(400, 'Unknown role');
  if (await User.exists({ email: String(req.body.email).toLowerCase().trim() })) throw new HttpError(400, 'Email already registered');
  const user = new User(pick(req.body, ['name', 'email', 'role', 'phone', 'registerAliases']));
  await user.setPassword(req.body.password);
  await user.save();
  await audit(req, 'create', 'User', user._id, `Created ${user.role} ${user.email}`);
  res.status(201).json({ success: true, data: user.toSafeJSON() });
});

router.put('/:id', async (req, res) => {
  assertId(req.params.id);
  const user = await User.findById(req.params.id);
  if (!user) throw new HttpError(404, 'Staff not found');
  const updates = pick(req.body, ['name', 'role', 'isActive', 'phone', 'registerAliases']);
  if (String(user._id) === String(req.user._id) && ((updates.role && updates.role !== 'owner') || updates.isActive === false)) {
    throw new HttpError(400, 'You cannot remove your own owner access');
  }
  Object.assign(user, updates);
  if (req.body.unlock) {
    user.lockUntil = undefined;
    user.failedLogins = 0;
  }
  await user.save();
  await audit(req, 'update', 'User', user._id, `Updated ${Object.keys(updates).join(', ')}`);
  res.json({ success: true, data: user.toSafeJSON() });
});

router.put('/:id/reset-password', async (req, res) => {
  assertId(req.params.id);
  if (!User.isStrongPassword(req.body.password)) throw new HttpError(400, WEAK);
  const user = await User.findById(req.params.id);
  if (!user) throw new HttpError(404, 'Staff not found');
  await user.setPassword(req.body.password);
  user.lockUntil = undefined;
  user.failedLogins = 0;
  await user.save();
  await audit(req, 'update', 'User', user._id, 'Password reset by owner');
  res.json({ success: true, message: 'Password reset' });
});

router.delete('/:id', async (req, res) => {
  assertId(req.params.id);
  if (req.params.id === String(req.user._id)) throw new HttpError(400, 'Cannot delete your own account');
  const user = await User.findByIdAndDelete(req.params.id);
  if (!user) throw new HttpError(404, 'Staff not found');
  await audit(req, 'delete', 'User', user._id, `Deleted ${user.email}`);
  res.json({ success: true, message: 'Staff deleted' });
});

module.exports = router;
