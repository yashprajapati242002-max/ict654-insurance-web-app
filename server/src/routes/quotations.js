const express = require('express');
const PolicyQuotation = require('../models/PolicyQuotation');
const { HttpError, pick, assertId } = require('../utils/http');

/** Quotes from several insurers for one renewal, so staff can compare. */
const router = express.Router({ mergeParams: true });
const commission = (premium, rate) => Math.round(((Number(premium) || 0) * (Number(rate) || 0)) / 100);

router.get('/', async (req, res) => {
  assertId(req.params.policyId, 'policyId');
  res.json({ success: true, data: await PolicyQuotation.find({ policyId: req.params.policyId }).sort({ premium: 1 }) });
});

router.post('/', async (req, res) => {
  assertId(req.params.policyId, 'policyId');
  const { company, premium, sumInsured, commissionRate, notes, customerId, policyType } = req.body;
  if (!company) throw new HttpError(400, 'Company required');
  const quote = await PolicyQuotation.create({
    policyId: req.params.policyId,
    customerId: customerId || undefined,
    policyType,
    company,
    premium: Number(premium) || 0,
    sumInsured: Number(sumInsured) || 0,
    commissionRate: Number(commissionRate) || 0,
    commissionAmount: commission(premium, commissionRate),
    notes,
    createdBy: req.user._id,
  });
  res.status(201).json({ success: true, data: quote });
});

router.put('/:id', async (req, res) => {
  assertId(req.params.id);
  const update = pick(req.body, ['company', 'premium', 'sumInsured', 'commissionRate', 'notes', 'selected']);
  const existing = await PolicyQuotation.findOne({ _id: req.params.id, policyId: req.params.policyId });
  if (!existing) throw new HttpError(404, 'Not found');
  Object.assign(existing, update);
  existing.commissionAmount = commission(existing.premium, existing.commissionRate);
  if (update.selected) await PolicyQuotation.updateMany({ policyId: req.params.policyId, _id: { $ne: existing._id } }, { selected: false });
  await existing.save();
  res.json({ success: true, data: existing });
});

router.delete('/:id', async (req, res) => {
  assertId(req.params.id);
  await PolicyQuotation.findOneAndDelete({ _id: req.params.id, policyId: req.params.policyId });
  res.json({ success: true });
});

module.exports = router;
