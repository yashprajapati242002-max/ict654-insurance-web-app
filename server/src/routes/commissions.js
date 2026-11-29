const express = require('express');
const Commission = require('../models/Commission');
const { requireRole } = require('../middleware/auth');
const { audit } = require('../middleware/audit');
const { HttpError, pick, assertId, searchRegexes } = require('../utils/http');

const router = express.Router();
router.use(requireRole('owner', 'manager'));

router.get('/', async (req, res) => {
  const { company, status, type, contestId, search } = req.query;
  const page = Math.max(1, parseInt(req.query.page, 10) || 1);
  const limit = Math.min(500, parseInt(req.query.limit, 10) || 50);
  const filter = {};
  if (company) filter.company = String(company);
  if (status) filter.status = String(status);
  if (type) filter.commissionType = String(type);
  if (contestId) filter.contestId = contestId === 'none' ? null : contestId;
  if (search) {
    const { nameRe, looseRe } = searchRegexes(search);
    filter.$or = [{ customerName: nameRe }, { agentName: nameRe }, { policyNumber: looseRe }, { customerPhone: looseRe }];
  }
  const [total, data] = await Promise.all([Commission.countDocuments(filter), Commission.find(filter).sort({ createdAt: -1 }).skip((page - 1) * limit).limit(limit)]);
  res.json({ success: true, data, total, page, pages: Math.ceil(total / limit) });
});

router.get('/stats', async (req, res) => {
  const [totals, byCompany, byType] = await Promise.all([
    Commission.aggregate([{ $group: { _id: '$status', amount: { $sum: '$amount' }, count: { $sum: 1 } } }]),
    Commission.aggregate([
      { $group: { _id: '$company', total: { $sum: '$amount' }, pending: { $sum: { $cond: [{ $eq: ['$status', 'pending'] }, '$amount', 0] } }, paid: { $sum: { $cond: [{ $eq: ['$status', 'paid'] }, '$amount', 0] } }, count: { $sum: 1 } } },
      { $sort: { total: -1 } },
    ]),
    Commission.aggregate([{ $group: { _id: '$commissionType', amount: { $sum: '$amount' }, count: { $sum: 1 } } }]),
  ]);
  const by = Object.fromEntries(totals.map((t) => [t._id, t]));
  res.json({ success: true, data: { totalPending: by.pending?.amount || 0, totalPaid: by.paid?.amount || 0, countPending: by.pending?.count || 0, countPaid: by.paid?.count || 0, byCompany, byType } });
});

router.post('/', async (req, res) => {
  const fields = ['policyId', 'customerId', 'policyNumber', 'policyType', 'policyPremium', 'policyStart', 'policyEnd', 'company', 'customerName', 'customerPhone', 'commissionType', 'contestId', 'agentName', 'percent', 'amount', 'status', 'paidDate', 'notes'];
  const doc = await Commission.create({ ...pick(req.body, fields), createdBy: req.user._id });
  await audit(req, 'create', 'Commission', doc._id, `Commission ${doc.commissionType} ${doc.policyNumber}`);
  res.status(201).json({ success: true, data: doc });
});

router.put('/:id', async (req, res) => {
  assertId(req.params.id);
  const { amount, percent, status, agentName, contestId, paidDate, notes } = req.body;
  const update = {};
  if (amount != null) update.amount = amount;
  if (percent != null) update.percent = percent;
  if (status) update.status = status;
  if (agentName != null) update.agentName = agentName;
  if (contestId !== undefined) update.contestId = contestId || null;
  if (notes != null) update.notes = notes;
  if (paidDate) update.paidDate = paidDate;
  else if (status === 'paid') update.paidDate = new Date();
  const doc = await Commission.findByIdAndUpdate(req.params.id, update, { new: true, runValidators: true });
  if (!doc) throw new HttpError(404, 'Commission not found');
  await audit(req, 'update', 'Commission', doc._id, `Commission ${doc.status} $${doc.amount}`);
  res.json({ success: true, data: doc });
});

router.delete('/:id', async (req, res) => {
  assertId(req.params.id);
  await Commission.findByIdAndDelete(req.params.id);
  await audit(req, 'delete', 'Commission', req.params.id, 'Deleted commission');
  res.json({ success: true, message: 'Deleted' });
});

module.exports = router;
