const express = require('express');
const Escalation = require('../models/Escalation');
const { HttpError, pick, assertId } = require('../utils/http');

/** Staff pass a renewal up to a manager ("customer not convinced", "call back", ...). */
const router = express.Router();
const isManager = (u) => ['owner', 'manager'].includes(u.role);
const inbox = (u) => (u.role === 'owner' ? { $in: ['owner', 'all'] } : { $in: ['manager', 'all'] });

router.get('/count', async (req, res) => {
  if (!isManager(req.user)) return res.json({ success: true, count: 0 });
  const count = await Escalation.countDocuments({ status: 'pending', toRole: inbox(req.user) });
  return res.json({ success: true, count });
});

router.get('/', async (req, res) => {
  const filter = isManager(req.user) ? { toRole: inbox(req.user) } : { fromUser: req.user._id };
  if (req.query.status) filter.status = String(req.query.status);
  const data = await Escalation.find(filter).sort({ createdAt: -1 }).limit(Math.min(200, parseInt(req.query.limit, 10) || 30));
  res.json({ success: true, data });
});

router.post('/', async (req, res) => {
  const esc = await Escalation.create({ ...pick(req.body, ['toRole', 'type', 'customerName', 'customerPhone', 'policyType', 'note']), fromUser: req.user._id, fromUserName: req.user.name });
  res.status(201).json({ success: true, data: esc });
});

router.put('/:id', async (req, res) => {
  assertId(req.params.id);
  if (!isManager(req.user)) throw new HttpError(403, 'Only a manager can update an escalation');
  const update = { status: req.body.status };
  if (req.body.resolvedNote) update.resolvedNote = req.body.resolvedNote;
  if (['resolved', 'seen'].includes(req.body.status)) update.resolvedBy = req.user._id;
  const esc = await Escalation.findByIdAndUpdate(req.params.id, update, { new: true, runValidators: true });
  if (!esc) throw new HttpError(404, 'Not found');
  res.json({ success: true, data: esc });
});

module.exports = router;
