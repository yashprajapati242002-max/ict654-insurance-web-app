const express = require('express');
const Customer = require('../models/Customer');
const Family = require('../models/Family');
const { requireRole } = require('../middleware/auth');
const { audit } = require('../middleware/audit');
const { HttpError, pick, requireFields, paging, assertId } = require('../utils/http');
const { splitTitle, looksLikeBusiness, escapeRegex } = require('../utils/text');
const { parsePhones } = require('../utils/phone');

const router = express.Router();

const EDITABLE = ['fullName', 'title', 'email', 'referrerCode', 'agency', 'notes', 'isBusiness'];

function applyDerived(customer, body) {
  if (body.fullName !== undefined) {
    const { title, name, key } = splitTitle(body.fullName);
    customer.fullName = name;
    customer.nameKey = key;
    if (title && !body.title) customer.title = title;
    if (body.isBusiness === undefined) customer.isBusiness = looksLikeBusiness(name);
  }
  if (body.phones !== undefined) {
    const cells = Array.isArray(body.phones) ? body.phones : [body.phones];
    customer.phones = parsePhones(...cells.map((p) => (typeof p === 'object' && p ? p.raw || p.e164 : p)));
  }
}

async function resolveFamily(body) {
  if (body.family) {
    assertId(body.family, 'family');
    const family = await Family.findById(body.family);
    if (!family) throw new HttpError(400, 'Family not found');
    return family._id;
  }
  if (body.familyCode) {
    const code = String(body.familyCode).toUpperCase().trim();
    const family = await Family.findOneAndUpdate({ code }, { $setOnInsert: { code } }, { upsert: true, new: true });
    return family._id;
  }
  return undefined;
}

router.get('/', async (req, res) => {
  const { limit, skip, page } = paging(req.query);
  const filter = { mergedInto: null };
  if (req.query.q) {
    const rx = new RegExp(escapeRegex(String(req.query.q).trim()), 'i');
    const digits = String(req.query.q).replace(/\D/g, '');
    filter.$or = [{ fullName: rx }, { referrerCode: rx }];
    if (digits.length >= 4) filter.$or.push({ 'phones.raw': new RegExp(digits) }, { 'phones.e164': new RegExp(digits.replace(/^0/, '')) });
  }
  if (req.query.family) {
    assertId(req.query.family, 'family');
    filter.family = req.query.family;
  }
  if (req.query.flag) filter.flags = req.query.flag;
  if (req.query.business === 'true') filter.isBusiness = true;
  const [customers, total] = await Promise.all([
    Customer.find(filter).populate('family', 'code name').sort({ fullName: 1 }).skip(skip).limit(limit),
    Customer.countDocuments(filter),
  ]);
  res.json({ customers, total, page, limit });
});

router.get('/:id', async (req, res) => {
  assertId(req.params.id);
  const customer = await Customer.findById(req.params.id).populate('family', 'code name');
  if (!customer) throw new HttpError(404, 'Customer not found');
  const relatives = customer.family
    ? await Customer.find({ family: customer.family._id, _id: { $ne: customer._id }, mergedInto: null }).select('fullName title isBusiness')
    : [];
  await audit(req, 'view', 'Customer', customer._id, `Viewed ${customer.fullName}`);
  res.json({ customer, relatives });
});

router.post('/', async (req, res) => {
  requireFields(req.body, ['fullName']);
  const customer = new Customer(pick(req.body, EDITABLE));
  applyDerived(customer, req.body);
  customer.family = await resolveFamily(req.body);
  await customer.save();
  await audit(req, 'create', 'Customer', customer._id, `Created ${customer.fullName}`);
  res.status(201).json({ customer });
});

router.patch('/:id', async (req, res) => {
  assertId(req.params.id);
  const customer = await Customer.findById(req.params.id);
  if (!customer) throw new HttpError(404, 'Customer not found');
  Object.assign(customer, pick(req.body, EDITABLE));
  applyDerived(customer, req.body);
  if (req.body.family || req.body.familyCode) customer.family = await resolveFamily(req.body);
  await customer.save();
  await audit(req, 'update', 'Customer', customer._id, `Updated ${Object.keys(req.body).join(', ')}`);
  res.json({ customer });
});

// Customers are deactivated, not deleted, so policy history is kept
router.delete('/:id', requireRole('admin'), async (req, res) => {
  assertId(req.params.id);
  const customer = await Customer.findByIdAndUpdate(req.params.id, { active: false }, { new: true });
  if (!customer) throw new HttpError(404, 'Customer not found');
  await audit(req, 'delete', 'Customer', customer._id, `Deactivated ${customer.fullName}`);
  res.json({ customer });
});

module.exports = router;
