const express = require('express');
const Contest = require('../models/Contest');
const Commission = require('../models/Commission');
const { requireRole } = require('../middleware/auth');
const { HttpError, pick, assertId } = require('../utils/http');

const router = express.Router();
router.use(requireRole('owner', 'manager'));
const EMPTY = { count: 0, total: 0, pending: 0, paid: 0, premiumCollected: 0 };

router.get('/', async (req, res) => {
  const filter = req.query.status ? { status: String(req.query.status) } : {};
  const contests = await Contest.find(filter).sort({ createdAt: -1 });
  const agg = await Commission.aggregate([
    { $match: { contestId: { $in: contests.map((c) => c._id) } } },
    {
      $group: {
        _id: '$contestId',
        count: { $sum: 1 },
        total: { $sum: '$amount' },
        pending: { $sum: { $cond: [{ $eq: ['$status', 'pending'] }, '$amount', 0] } },
        paid: { $sum: { $cond: [{ $eq: ['$status', 'paid'] }, '$amount', 0] } },
        premiumCollected: { $sum: { $ifNull: ['$policyPremium', 0] } },
      },
    },
  ]);
  const stats = Object.fromEntries(agg.map((a) => [String(a._id), a]));
  res.json({ success: true, data: contests.map((c) => ({ ...c.toObject(), stats: stats[String(c._id)] || EMPTY })) });
});

router.post('/', async (req, res) => {
  if (!req.body.name) throw new HttpError(400, 'Contest name is required');
  const contest = await Contest.create({ ...pick(req.body, ['name', 'description', 'startDate', 'endDate']), targetPremium: Number(req.body.targetPremium) || 0, createdBy: req.user._id });
  res.status(201).json({ success: true, data: { ...contest.toObject(), stats: EMPTY } });
});

router.put('/:id', async (req, res) => {
  assertId(req.params.id);
  const update = pick(req.body, ['name', 'description', 'startDate', 'endDate', 'status']);
  if (req.body.targetPremium != null) update.targetPremium = Number(req.body.targetPremium) || 0;
  const contest = await Contest.findByIdAndUpdate(req.params.id, update, { new: true, runValidators: true });
  if (!contest) throw new HttpError(404, 'Contest not found');
  res.json({ success: true, data: contest });
});

router.delete('/:id', async (req, res) => {
  assertId(req.params.id);
  await Contest.findByIdAndDelete(req.params.id);
  await Commission.updateMany({ contestId: req.params.id }, { contestId: null });
  res.json({ success: true, message: 'Deleted' });
});

module.exports = router;
