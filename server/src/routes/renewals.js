const express = require('express');
const Renewal = require('../models/Renewal');
const Policy = require('../models/Policy');
const User = require('../models/User');
const { audit } = require('../middleware/audit');
const { HttpError, paging, assertId } = require('../utils/http');
const { addDays, addYears, today } = require('../utils/dates');
const { dueReminders, reminderStage } = require('../services/reminders');
const config = require('../config');

const router = express.Router();
const { RENEWAL_STATUSES, OPEN_STATUSES } = Renewal;

function buildFilter(query, user) {
  const filter = {};
  if (query.status === 'open') filter.status = { $in: OPEN_STATUSES };
  else if (query.status) filter.status = query.status;
  if (query.mine === 'true') filter.assignedTo = user._id;
  else if (query.assignedTo === 'none') filter.assignedTo = null;
  else if (query.assignedTo) {
    assertId(query.assignedTo, 'assignedTo');
    filter.assignedTo = query.assignedTo;
  }
  if (query.from || query.to) {
    filter.dueDate = {};
    if (query.from) filter.dueDate.$gte = new Date(query.from);
    if (query.to) filter.dueDate.$lte = new Date(query.to);
  }
  if (query.withinDays) filter.dueDate = { ...(filter.dueDate || {}), $lte: addDays(today(), Number(query.withinDays)) };
  if (query.flag) filter.flags = query.flag;
  return filter;
}

const POPULATE = [
  { path: 'customer', select: 'fullName title phones family' },
  { path: 'family', select: 'code' },
  { path: 'assignedTo', select: 'name' },
  { path: 'policy', select: 'product insurer premium vehicle line insurerRaw productRaw', populate: [{ path: 'product', select: 'name line' }, { path: 'insurer', select: 'name' }] },
];

router.get('/', async (req, res) => {
  const { limit, skip, page } = paging(req.query);
  const filter = buildFilter(req.query, req.user);
  if (req.query.insurer || req.query.line) {
    const pf = {};
    if (req.query.insurer) pf.insurer = req.query.insurer;
    if (req.query.line) pf.line = req.query.line;
    filter.policy = { $in: (await Policy.find(pf).select('_id').lean()).map((p) => p._id) };
  }
  const [renewals, total] = await Promise.all([
    Renewal.find(filter).populate(POPULATE).sort({ dueDate: 1, _id: 1 }).skip(skip).limit(limit),
    Renewal.countDocuments(filter),
  ]);
  res.json({ renewals: renewals.map((r) => ({ ...r.toObject(), reminder: reminderStage(r) })), total, page, limit });
});

/** Reminders due now: 30/14/7 days before, plus overdue. ?mine=true for the logged-in user. */
router.get('/reminders', async (req, res) => {
  const filter = { status: { $in: OPEN_STATUSES }, dueDate: { $lte: addDays(today(), Math.max(...config.reminderDays)) } };
  if (req.query.mine === 'true') filter.assignedTo = req.user._id;
  const renewals = await Renewal.find(filter).populate(POPULATE).sort({ dueDate: 1 }).limit(1000);
  const due = dueReminders(renewals).map(({ renewal, reminder }) => ({ ...renewal.toObject(), reminder }));
  res.json({ reminders: due.slice(0, Number(req.query.limit) || 200), total: due.length });
});

router.get('/:id', async (req, res) => {
  assertId(req.params.id);
  const renewal = await Renewal.findById(req.params.id).populate(POPULATE).populate('history.by', 'name');
  if (!renewal) throw new HttpError(404, 'Renewal not found');
  await audit(req, 'view', 'Renewal', renewal._id, 'Viewed renewal');
  res.json({ renewal: { ...renewal.toObject(), reminder: reminderStage(renewal) } });
});

/**
 * Move a renewal through the pipeline, assign it, or record the new premium.
 * Body: { status?, assignedTo?, premium?, note? }
 */
router.patch('/:id', async (req, res) => {
  assertId(req.params.id);
  const renewal = await Renewal.findById(req.params.id);
  if (!renewal) throw new HttpError(404, 'Renewal not found');
  const { status, assignedTo, premium, note } = req.body;
  const by = { by: req.user._id, byName: req.user.name };
  const changes = [];

  if (assignedTo !== undefined) {
    let user = null;
    if (assignedTo) {
      assertId(assignedTo, 'assignedTo');
      user = await User.findOne({ _id: assignedTo, active: true });
      if (!user) throw new HttpError(400, 'Staff member not found');
    }
    renewal.history.push({ ...by, action: 'assigned', from: renewal.assignedToName || '', to: user ? user.name : 'nobody' });
    renewal.assignedTo = user ? user._id : null;
    renewal.assignedToName = user ? user.name : undefined;
    renewal.assignedDate = today();
    changes.push('assignee');
  }
  if (premium !== undefined) {
    const n = Number(premium);
    if (!Number.isFinite(n) || n < 0) throw new HttpError(400, 'Premium must be a positive amount');
    renewal.premium = n;
    changes.push('premium');
  }
  let next = null;
  if (status !== undefined && status !== renewal.status) {
    if (!RENEWAL_STATUSES.includes(status)) throw new HttpError(400, `Status must be one of ${RENEWAL_STATUSES.join(', ')}`);
    if (!OPEN_STATUSES.includes(renewal.status)) throw new HttpError(409, `This renewal is already ${renewal.status}`);
    if (status === 'lapsed' && !note) throw new HttpError(400, 'Add a note saying why the policy lapsed');
    renewal.history.push({ ...by, action: 'status', from: renewal.status, to: status, note });
    renewal.status = status;
    changes.push(`status → ${status}`);
    const policy = await Policy.findById(renewal.policy);
    if (status === 'renewed' && policy) {
      policy.premium = renewal.premium ?? policy.premium;
      policy.lastRenewalMonth = renewal.dueDate;
      policy.status = 'active';
      await policy.save();
      // The next cycle starts straight away, so nothing falls through the cracks
      next = await Renewal.create({ policy: policy._id, customer: renewal.customer, family: renewal.family, dueDate: addYears(renewal.dueDate, 1), assignedTo: renewal.assignedTo, assignedToName: renewal.assignedToName, premium: renewal.premium, previousPremium: renewal.premium, history: [{ ...by, action: 'created', note: 'Next yearly renewal' }] });
    }
    if (status === 'lapsed' && policy) {
      policy.status = 'lapsed';
      await policy.save();
    }
  } else if (note) {
    renewal.history.push({ ...by, action: 'note', note });
    changes.push('note');
  }
  await renewal.save();
  await audit(req, 'update', 'Renewal', renewal._id, changes.join(', ') || 'No change');
  res.json({ renewal, next });
});

/** Tick off a reminder stage (30, 14 or 7). */
router.post('/:id/reminders/:days', async (req, res) => {
  assertId(req.params.id);
  const days = Number(req.params.days);
  if (!config.reminderDays.includes(days)) throw new HttpError(400, `Reminder must be one of ${config.reminderDays.join(', ')} days`);
  // Ticking a later stage also covers the earlier, longer ones (14 covers 30)
  const covered = config.reminderDays.filter((d) => d >= days);
  const renewal = await Renewal.findByIdAndUpdate(
    req.params.id,
    { $addToSet: { remindersDone: { $each: covered } }, $push: { history: { by: req.user._id, byName: req.user.name, action: 'reminder', note: `${days}-day reminder done` } } },
    { new: true },
  );
  if (!renewal) throw new HttpError(404, 'Renewal not found');
  await audit(req, 'update', 'Renewal', renewal._id, `${days}-day reminder done`);
  res.json({ renewal });
});

module.exports = router;
