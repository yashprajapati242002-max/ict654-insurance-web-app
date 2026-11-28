const express = require('express');
const User = require('../models/User');
const { requireRole } = require('../middleware/auth');
const { audit } = require('../middleware/audit');
const { HttpError, pick, requireFields, assertId } = require('../utils/http');

const router = express.Router();

// Staff can see the team list (for assigning renewals and leads)
router.get('/', async (req, res) => {
  const filter = req.user.role === 'admin' && req.query.all === 'true' ? {} : { active: true };
  const users = await User.find(filter).sort({ name: 1 });
  res.json({ users: users.map((u) => u.toSafeJSON()) });
});

router.post('/', requireRole('admin'), async (req, res) => {
  requireFields(req.body, ['name', 'email', 'password']);
  if (!User.isStrongPassword(req.body.password)) throw new HttpError(400, 'Password must be at least 10 characters and include a letter and a number');
  const user = new User(pick(req.body, ['name', 'email', 'role', 'registerAliases']));
  await user.setPassword(req.body.password);
  await user.save();
  await audit(req, 'create', 'User', user._id, `Created ${user.role} ${user.email}`);
  res.status(201).json({ user: user.toSafeJSON() });
});

router.patch('/:id', requireRole('admin'), async (req, res) => {
  assertId(req.params.id);
  const user = await User.findById(req.params.id);
  if (!user) throw new HttpError(404, 'User not found');
  const updates = pick(req.body, ['name', 'email', 'role', 'active', 'registerAliases']);
  if (String(user._id) === String(req.user._id) && (updates.role === 'staff' || updates.active === false)) {
    throw new HttpError(400, 'You cannot remove your own admin access');
  }
  Object.assign(user, updates);
  if (req.body.password) {
    if (!User.isStrongPassword(req.body.password)) throw new HttpError(400, 'Password must be at least 10 characters and include a letter and a number');
    await user.setPassword(req.body.password);
  }
  if (req.body.unlock) {
    user.lockUntil = undefined;
    user.failedLogins = 0;
  }
  await user.save();
  await audit(req, 'update', 'User', user._id, `Updated ${Object.keys(updates).concat(req.body.password ? ['password'] : []).join(', ')}`);
  res.json({ user: user.toSafeJSON() });
});

module.exports = router;
