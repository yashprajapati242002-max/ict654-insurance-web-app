const express = require('express');
const Family = require('../models/Family');
const Customer = require('../models/Customer');
const { requireRole } = require('../middleware/auth');
const { audit } = require('../middleware/audit');
const { HttpError, pick, requireFields, paging, assertId } = require('../utils/http');
const { escapeRegex } = require('../utils/text');

const router = express.Router();

router.get('/', async (req, res) => {
  const { limit, skip, page } = paging(req.query);
  const filter = {};
  if (req.query.q) filter.$or = [{ code: new RegExp(escapeRegex(req.query.q), 'i') }, { name: new RegExp(escapeRegex(req.query.q), 'i') }];
  const [families, total] = await Promise.all([Family.find(filter).sort({ code: 1 }).skip(skip).limit(limit), Family.countDocuments(filter)]);
  res.json({ families, total, page, limit });
});

router.get('/:id', async (req, res) => {
  assertId(req.params.id);
  const family = await Family.findById(req.params.id);
  if (!family) throw new HttpError(404, 'Family not found');
  const members = await Customer.find({ family: family._id, mergedInto: null }).sort({ fullName: 1 });
  await audit(req, 'view', 'Family', family._id, `Viewed family ${family.code}`);
  res.json({ family, members });
});

router.post('/', async (req, res) => {
  requireFields(req.body, ['code']);
  const family = await Family.create(pick(req.body, ['code', 'name', 'notes']));
  await audit(req, 'create', 'Family', family._id, `Created family ${family.code}`);
  res.status(201).json({ family });
});

router.patch('/:id', async (req, res) => {
  assertId(req.params.id);
  const family = await Family.findByIdAndUpdate(req.params.id, pick(req.body, ['name', 'notes']), { new: true, runValidators: true });
  if (!family) throw new HttpError(404, 'Family not found');
  await audit(req, 'update', 'Family', family._id, 'Updated family details');
  res.json({ family });
});

router.delete('/:id', requireRole('admin'), async (req, res) => {
  assertId(req.params.id);
  const members = await Customer.countDocuments({ family: req.params.id });
  if (members) throw new HttpError(409, 'Move or remove the family members first');
  await Family.findByIdAndDelete(req.params.id);
  await audit(req, 'delete', 'Family', req.params.id, 'Deleted empty family');
  res.json({ ok: true });
});

module.exports = router;
