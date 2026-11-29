const express = require('express');
const Customer = require('../models/Customer');
const Policy = require('../models/Policy');
const { requireRole } = require('../middleware/auth');
const { audit } = require('../middleware/audit');
const { HttpError, pick, requireFields, assertId, searchRegexes } = require('../utils/http');
const { splitTitle, looksLikeBusiness } = require('../utils/text');
const { parsePhones } = require('../utils/phone');
const { suggestDuplicates, mergeCustomers } = require('../services/duplicates');

const router = express.Router();
const MANAGERS = ['owner', 'manager'];
const EDITORS = ['owner', 'manager', 'renewal_employee'];
const EDITABLE = ['name', 'title', 'phone', 'email', 'dob', 'address', 'groupCode', 'notes', 'isBusiness', 'referrerCode', 'agency'];

function applyDerived(customer, body) {
  if (body.name !== undefined) {
    const { title, name, key } = splitTitle(body.name);
    customer.name = name || String(body.name).trim();
    customer.nameKey = key;
    if (title && !body.title) customer.title = title;
    if (body.isBusiness === undefined) customer.isBusiness = looksLikeBusiness(customer.name);
  }
  if (body.phone !== undefined) {
    const parsed = parsePhones(body.phone);
    const others = (customer.phones || []).filter((p) => !parsed.some((n) => n.e164 && n.e164 === p.e164));
    customer.phones = [...parsed, ...others];
    const main = parsed.find((p) => p.valid);
    if (main && main.e164.startsWith('+61')) customer.phone = `0${main.e164.slice(3)}`;
  }
  if (body.groupCode !== undefined) customer.groupCode = body.groupCode ? String(body.groupCode).trim().toUpperCase() : undefined;
}

router.get('/', async (req, res) => {
  const page = Math.max(1, parseInt(req.query.page, 10) || 1);
  const limit = Math.min(500, Math.max(1, parseInt(req.query.limit, 10) || 20));
  const query = { mergedInto: null };
  if (req.query.search) {
    const { nameRe, looseRe } = searchRegexes(req.query.search);
    query.$or = [{ name: nameRe }, { phone: looseRe }, { email: looseRe }, { groupCode: looseRe }];
  }
  if (req.query.groupCode) query.groupCode = String(req.query.groupCode).toUpperCase();
  if (req.query.flag) query.flags = String(req.query.flag);
  const [customers, total] = await Promise.all([
    Customer.find(query).sort({ createdAt: -1, _id: 1 }).skip((page - 1) * limit).limit(limit),
    Customer.countDocuments(query),
  ]);
  res.json({ success: true, data: customers, total, page, pages: Math.ceil(total / limit) });
});

/** Cross-sell segments: who holds one kind of cover with us but not another. */
router.get('/cross-sell', requireRole(...MANAGERS), async (req, res) => {
  const customers = await Customer.find({ mergedInto: null }).select('name phone email groupCode isBusiness').lean();
  const policies = await Policy.find({ status: 'active' }).select('customerId type').lean();
  const types = new Map();
  for (const p of policies) {
    const k = String(p.customerId);
    if (!types.has(k)) types.set(k, new Set());
    types.get(k).add(p.type);
  }
  const t = (c) => types.get(String(c._id)) || new Set();
  const hasHealth = (c) => t(c).has('health');
  const hasMotor = (c) => ['motor_2w', 'motor_4w', 'gcv'].some((x) => t(c).has(x));
  const hasLife = (c) => t(c).has('life') || t(c).has('term');
  const active = customers.filter((c) => t(c).size > 0);
  res.json({
    success: true,
    data: {
      healthNoMotor: active.filter((c) => hasHealth(c) && !hasMotor(c)),
      motorNoHealth: active.filter((c) => hasMotor(c) && !hasHealth(c)),
      noLifeTerm: active.filter((c) => !c.isBusiness && !hasLife(c)),
      singlePolicy: active.filter((c) => t(c).size === 1),
    },
  });
});

/** Likely duplicates inside the same group, for staff to review */
router.get('/duplicates', async (req, res) => {
  const pairs = await suggestDuplicates({ limit: Math.min(500, Number(req.query.limit) || 100) });
  res.json({ success: true, data: pairs.map((p) => ({ score: p.score, groupCode: p.a.groupCode, a: { _id: p.a._id, name: p.a.name, phone: p.a.phone }, b: { _id: p.b._id, name: p.b.name, phone: p.b.phone } })) });
});

/** Merge this customer into another: POST /customers/:id/merge { into } */
router.post('/:id/merge', requireRole(...EDITORS), async (req, res) => {
  assertId(req.params.id);
  requireFields(req.body, ['into']);
  assertId(req.body.into, 'into');
  const { target, moved } = await mergeCustomers(req.params.id, req.body.into);
  await audit(req, 'merge', 'Customer', req.params.id, `Merged into ${target.name} (${target._id}); moved ${JSON.stringify(moved)}`);
  res.json({ success: true, data: target, moved });
});

router.get('/:id', async (req, res) => {
  assertId(req.params.id);
  const customer = await Customer.findById(req.params.id);
  if (!customer) throw new HttpError(404, 'Customer not found');
  const policies = await Policy.find({ customerId: customer._id }).populate('assignedTo', 'name').sort({ endDate: 1 });
  const relatives = customer.groupCode ? await Customer.find({ groupCode: customer.groupCode, _id: { $ne: customer._id }, mergedInto: null }).select('name phone isBusiness') : [];
  await audit(req, 'view', 'Customer', customer._id, `Viewed ${customer.name}`);
  res.json({ success: true, data: { ...customer.toJSON(), policies, relatives } });
});

router.post('/', requireRole(...EDITORS), async (req, res) => {
  requireFields(req.body, ['name', 'phone']);
  const customer = new Customer({ ...pick(req.body, EDITABLE), createdBy: req.user._id });
  applyDerived(customer, req.body);
  await customer.save();
  await audit(req, 'create', 'Customer', customer._id, `Created ${customer.name}`);
  res.status(201).json({ success: true, data: customer });
});

router.put('/:id', requireRole(...EDITORS), async (req, res) => {
  assertId(req.params.id);
  const customer = await Customer.findById(req.params.id);
  if (!customer) throw new HttpError(404, 'Customer not found');
  Object.assign(customer, pick(req.body, EDITABLE));
  applyDerived(customer, req.body);
  await customer.save();
  await audit(req, 'update', 'Customer', customer._id, `Updated ${Object.keys(pick(req.body, EDITABLE)).join(', ')}`);
  res.json({ success: true, data: customer });
});

router.delete('/:id', requireRole(...MANAGERS), async (req, res) => {
  assertId(req.params.id);
  const customer = await Customer.findByIdAndDelete(req.params.id);
  if (!customer) throw new HttpError(404, 'Customer not found');
  const removed = await Policy.deleteMany({ customerId: req.params.id });
  await audit(req, 'delete', 'Customer', customer._id, `Deleted ${customer.name} and ${removed.deletedCount} policies`);
  res.json({ success: true, message: 'Customer deleted' });
});

module.exports = router;
