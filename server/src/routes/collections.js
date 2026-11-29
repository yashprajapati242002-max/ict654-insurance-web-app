const express = require('express');
const Collection = require('../models/Collection');
const { requireRole } = require('../middleware/auth');
const { audit } = require('../middleware/audit');
const { HttpError, pick, assertId } = require('../utils/http');

const router = express.Router();
const ACCESS = requireRole('owner', 'manager', 'collection_employee');
const FIELDS = ['customerId', 'policyId', 'amount', 'dueAmount', 'mode', 'date', 'status', 'reference', 'notes'];

router.get('/', ACCESS, async (req, res) => {
  const { customerId, status } = req.query;
  const page = Math.max(1, parseInt(req.query.page, 10) || 1);
  const limit = Math.min(200, parseInt(req.query.limit, 10) || 20);
  const query = {};
  if (customerId) {
    assertId(customerId, 'customerId');
    query.customerId = customerId;
  }
  if (status) query.status = String(status);
  const [collections, total] = await Promise.all([
    Collection.find(query).populate('customerId', 'name phone email').populate('policyId', 'type policyNumber company premium').populate('collectedBy', 'name').sort({ date: -1 }).skip((page - 1) * limit).limit(limit),
    Collection.countDocuments(query),
  ]);
  res.json({ success: true, data: collections, total });
});

router.get('/summary', ACCESS, async (req, res) => {
  const now = new Date();
  const start = new Date(now.getFullYear(), now.getMonth(), 1);
  const [collected, pendingCount] = await Promise.all([
    Collection.aggregate([{ $match: { status: 'received', date: { $gte: start } } }, { $group: { _id: null, total: { $sum: '$amount' }, count: { $sum: 1 } } }]),
    Collection.countDocuments({ status: { $in: ['pending', 'partial', 'overdue'] } }),
  ]);
  res.json({ success: true, data: { collectedThisMonth: collected[0] || { total: 0, count: 0 }, pendingCount } });
});

router.post('/', ACCESS, async (req, res) => {
  const collection = await Collection.create({ ...pick(req.body, FIELDS), collectedBy: req.user._id });
  await audit(req, 'create', 'Collection', collection._id, `Payment $${collection.amount} (${collection.status})`);
  res.status(201).json({ success: true, data: collection });
});

router.put('/:id', ACCESS, async (req, res) => {
  assertId(req.params.id);
  const collection = await Collection.findByIdAndUpdate(req.params.id, pick(req.body, FIELDS), { new: true, runValidators: true });
  if (!collection) throw new HttpError(404, 'Collection not found');
  await audit(req, 'update', 'Collection', collection._id, `Payment ${collection.status}`);
  res.json({ success: true, data: collection });
});

router.delete('/:id', requireRole('owner', 'manager'), async (req, res) => {
  assertId(req.params.id);
  const collection = await Collection.findByIdAndDelete(req.params.id);
  if (!collection) throw new HttpError(404, 'Collection not found');
  await audit(req, 'delete', 'Collection', collection._id, 'Deleted payment record');
  res.json({ success: true, message: 'Collection deleted' });
});

module.exports = router;
