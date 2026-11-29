const express = require('express');
const rateLimit = require('express-rate-limit');
const Contact = require('../models/Contact');
const config = require('../config');
const { requireAuth, requireRole } = require('../middleware/auth');
const { HttpError, pick, requireFields, assertId } = require('../utils/http');

const router = express.Router();

// The public form is open to anyone, so it is rate limited
const formLimiter = rateLimit({ windowMs: 60 * 60 * 1000, limit: config.env === 'test' ? 1000 : 10, standardHeaders: 'draft-7', legacyHeaders: false, message: { success: false, message: 'Too many messages, please try again later' } });

router.post('/', formLimiter, async (req, res) => {
  requireFields(req.body, ['name', 'phone', 'message']);
  const body = pick(req.body, ['name', 'phone', 'email', 'policyType', 'message']);
  await Contact.create({ ...body, marketingConsent: req.body.marketingConsent === true || req.body.marketingConsent === 'true' });
  res.status(201).json({ success: true, message: 'Message received! We will contact you shortly.' });
});

router.get('/', requireAuth, requireRole('owner', 'manager'), async (req, res) => {
  const query = req.query.status ? { status: String(req.query.status) } : {};
  const page = Math.max(1, parseInt(req.query.page, 10) || 1);
  const limit = Math.min(200, parseInt(req.query.limit, 10) || 20);
  const [data, total] = await Promise.all([Contact.find(query).sort({ createdAt: -1 }).skip((page - 1) * limit).limit(limit), Contact.countDocuments(query)]);
  res.json({ success: true, data, total });
});

router.put('/:id', requireAuth, requireRole('owner', 'manager'), async (req, res) => {
  assertId(req.params.id);
  const contact = await Contact.findByIdAndUpdate(req.params.id, { status: req.body.status }, { new: true, runValidators: true });
  if (!contact) throw new HttpError(404, 'Contact not found');
  res.json({ success: true, data: contact });
});

module.exports = router;
