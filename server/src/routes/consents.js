const express = require('express');
const Consent = require('../models/Consent');
const Customer = require('../models/Customer');
const { audit } = require('../middleware/audit');
const { HttpError, requireFields, assertId } = require('../utils/http');

const router = express.Router();

router.get('/customer/:id', async (req, res) => {
  assertId(req.params.id);
  const history = await Consent.find({ customer: req.params.id }).sort({ at: -1 });
  const current = (await Consent.currentFor([req.params.id])).get(String(req.params.id)) || {};
  res.json({ success: true, current, history });
});

/** Record consent given or withdrawn: { customer, channel, status, source } */
router.post('/', async (req, res) => {
  requireFields(req.body, ['customer', 'channel', 'status', 'source']);
  assertId(req.body.customer, 'customer');
  if (!Consent.CHANNELS.includes(req.body.channel)) throw new HttpError(400, `Channel must be one of ${Consent.CHANNELS.join(', ')}`);
  if (!(await Customer.exists({ _id: req.body.customer }))) throw new HttpError(404, 'Customer not found');
  const consent = await Consent.create({ customer: req.body.customer, channel: req.body.channel, status: req.body.status, source: req.body.source, note: req.body.note, recordedBy: req.user._id, recordedByName: req.user.name });
  await audit(req, 'consent', 'Customer', req.body.customer, `${req.body.channel} consent ${req.body.status} (${req.body.source})`);
  res.status(201).json({ success: true, data: consent });
});

/** One-step unsubscribe from all marketing: { customer, source? } */
router.post('/unsubscribe', async (req, res) => {
  requireFields(req.body, ['customer']);
  assertId(req.body.customer, 'customer');
  if (!(await Customer.exists({ _id: req.body.customer }))) throw new HttpError(404, 'Customer not found');
  const source = req.body.source || 'Unsubscribe request';
  await Consent.insertMany(Consent.CHANNELS.map((channel) => ({ customer: req.body.customer, channel, status: 'withdrawn', source, recordedBy: req.user._id, recordedByName: req.user.name })));
  await audit(req, 'consent', 'Customer', req.body.customer, 'Unsubscribed from all marketing');
  res.status(201).json({ success: true });
});

module.exports = router;
