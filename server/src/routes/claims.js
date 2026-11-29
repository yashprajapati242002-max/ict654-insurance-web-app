const express = require('express');
const Claim = require('../models/Claim');
const { requireRole } = require('../middleware/auth');
const { audit } = require('../middleware/audit');
const { HttpError, pick, assertId } = require('../utils/http');

const router = express.Router();
const ACCESS = requireRole('owner', 'manager', 'claim_employee');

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
  const [claims, total] = await Promise.all([
    Claim.find(query).populate('customerId', 'name phone email').populate('policyId', 'type policyNumber company').populate('notes.addedBy', 'name').sort({ createdAt: -1 }).skip((page - 1) * limit).limit(limit),
    Claim.countDocuments(query),
  ]);
  res.json({ success: true, data: claims, total });
});

router.get('/:id', ACCESS, async (req, res) => {
  assertId(req.params.id);
  const claim = await Claim.findById(req.params.id).populate('customerId', 'name phone email').populate('policyId', 'type policyNumber company').populate('notes.addedBy', 'name');
  if (!claim) throw new HttpError(404, 'Claim not found');
  res.json({ success: true, data: claim });
});

router.post('/', ACCESS, async (req, res) => {
  const body = pick(req.body, ['customerId', 'policyId', 'claimType', 'dateOfClaim', 'claimAmount', 'status']);
  const claim = await Claim.create({ ...body, notes: req.body.note ? [{ text: req.body.note, addedBy: req.user._id }] : [], updatedBy: req.user._id });
  await audit(req, 'create', 'Claim', claim._id, `Claim ${claim.claimType}`);
  res.status(201).json({ success: true, data: claim });
});

router.put('/:id', ACCESS, async (req, res) => {
  assertId(req.params.id);
  const claim = await Claim.findById(req.params.id);
  if (!claim) throw new HttpError(404, 'Claim not found');
  if (req.body.status) claim.status = req.body.status;
  if (req.body.note) claim.notes.push({ text: req.body.note, addedBy: req.user._id });
  claim.updatedBy = req.user._id;
  await claim.save();
  await claim.populate([{ path: 'customerId', select: 'name phone email' }, { path: 'policyId', select: 'type policyNumber company' }, { path: 'notes.addedBy', select: 'name' }]);
  await audit(req, 'update', 'Claim', claim._id, `Claim ${claim.status}`);
  res.json({ success: true, data: claim });
});

router.delete('/:id', requireRole('owner', 'manager'), async (req, res) => {
  assertId(req.params.id);
  const claim = await Claim.findByIdAndDelete(req.params.id);
  if (!claim) throw new HttpError(404, 'Claim not found');
  await audit(req, 'delete', 'Claim', claim._id, 'Deleted claim');
  res.json({ success: true, message: 'Claim deleted' });
});

module.exports = router;
