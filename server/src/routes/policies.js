const express = require('express');
const Policy = require('../models/Policy');
const Customer = require('../models/Customer');
const Product = require('../models/Product');
const Renewal = require('../models/Renewal');
const { audit } = require('../middleware/audit');
const { HttpError, pick, requireFields, paging, assertId } = require('../utils/http');
const { escapeRegex } = require('../utils/text');
const { nextRenewalDue, parseDateCell, startOfMonth } = require('../utils/dates');

const router = express.Router();
const EDITABLE = ['product', 'insurer', 'vehicle', 'premium', 'status', 'tier', 'remarks'];

router.get('/', async (req, res) => {
  const { limit, skip, page } = paging(req.query);
  const filter = {};
  for (const k of ['insurer', 'product', 'customer', 'family']) {
    if (req.query[k]) {
      assertId(req.query[k], k);
      filter[k] = req.query[k];
    }
  }
  if (req.query.line) filter.line = req.query.line;
  if (req.query.status) filter.status = req.query.status;
  if (req.query.flag) filter.flags = req.query.flag;
  if (req.query.insurerMatch) filter.insurerMatch = req.query.insurerMatch;
  if (req.query.q) {
    const rx = new RegExp(escapeRegex(String(req.query.q).trim()), 'i');
    const ids = await Customer.find({ fullName: rx }).select('_id').limit(500).lean();
    filter.$or = [{ customer: { $in: ids.map((c) => c._id) } }, { vehicle: rx }, { insurerRaw: rx }];
  }
  const [policies, total] = await Promise.all([
    Policy.find(filter).populate('customer', 'fullName title').populate('insurer', 'name').populate('product', 'name line').populate('family', 'code').sort({ lastRenewalMonth: 1, _id: 1 }).skip(skip).limit(limit),
    Policy.countDocuments(filter),
  ]);
  res.json({ policies, total, page, limit });
});

router.get('/:id', async (req, res) => {
  assertId(req.params.id);
  const policy = await Policy.findById(req.params.id).populate('customer', 'fullName title phones').populate('insurer').populate('product').populate('family', 'code');
  if (!policy) throw new HttpError(404, 'Policy not found');
  const renewals = await Renewal.find({ policy: policy._id }).populate('assignedTo', 'name').sort({ dueDate: -1 });
  await audit(req, 'view', 'Policy', policy._id, `Viewed policy of ${policy.customer ? policy.customer.fullName : ''}`);
  res.json({ policy, renewals });
});

router.post('/', async (req, res) => {
  requireFields(req.body, ['customer', 'product']);
  assertId(req.body.customer, 'customer');
  assertId(req.body.product, 'product');
  const [customer, product] = await Promise.all([Customer.findById(req.body.customer), Product.findById(req.body.product)]);
  if (!customer) throw new HttpError(400, 'Customer not found');
  if (!product) throw new HttpError(400, 'Product not found');
  const month = req.body.renewalMonth ? parseDateCell(req.body.renewalMonth) : null;
  if (req.body.renewalMonth && !month) throw new HttpError(400, 'renewalMonth must be a date (dd/mm/yyyy or yyyy-mm-dd)');
  const policy = await Policy.create({
    ...pick(req.body, EDITABLE),
    customer: customer._id,
    family: customer.family,
    line: product.line,
    insurerMatch: 'manual',
    lastRenewalMonth: month ? startOfMonth(month.date) : undefined,
  });
  if (month) {
    await Renewal.create({ policy: policy._id, customer: customer._id, family: customer.family, dueDate: nextRenewalDue(month.date), premium: policy.premium, assignedTo: req.body.assignedTo || req.user._id, history: [{ action: 'created', by: req.user._id, byName: req.user.name }] });
  }
  await audit(req, 'create', 'Policy', policy._id, `Added ${product.name} for ${customer.fullName}`);
  res.status(201).json({ policy });
});

router.patch('/:id', async (req, res) => {
  assertId(req.params.id);
  const updates = pick(req.body, EDITABLE);
  if (updates.product) {
    const product = await Product.findById(updates.product);
    if (!product) throw new HttpError(400, 'Product not found');
    updates.line = product.line;
  }
  if (updates.insurer) updates.insurerMatch = 'manual';
  const policy = await Policy.findByIdAndUpdate(req.params.id, updates, { new: true, runValidators: true });
  if (!policy) throw new HttpError(404, 'Policy not found');
  await audit(req, 'update', 'Policy', policy._id, `Updated ${Object.keys(updates).join(', ')}`);
  res.json({ policy });
});

module.exports = router;
