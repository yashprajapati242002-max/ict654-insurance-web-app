const express = require('express');
const Insurer = require('../models/Insurer');
const Product = require('../models/Product');
const { requireRole } = require('../middleware/auth');
const { audit } = require('../middleware/audit');
const { HttpError, pick, requireFields, assertId } = require('../utils/http');

const router = express.Router();
const EDITABLE = ['name', 'legalName', 'lines', 'aliases', 'website', 'contactPhone', 'active'];

router.get('/', async (req, res) => {
  const filter = req.query.all === 'true' ? {} : { active: true };
  if (req.query.line) filter.lines = req.query.line;
  const insurers = await Insurer.find(filter).sort({ name: 1 });
  res.json({ insurers });
});

router.get('/:id', async (req, res) => {
  assertId(req.params.id);
  const insurer = await Insurer.findById(req.params.id);
  if (!insurer) throw new HttpError(404, 'Insurer not found');
  res.json({ insurer });
});

router.post('/', requireRole('owner', 'manager'), async (req, res) => {
  requireFields(req.body, ['name']);
  const insurer = await Insurer.create(pick(req.body, EDITABLE));
  await audit(req, 'create', 'Insurer', insurer._id, `Created insurer ${insurer.name}`);
  res.status(201).json({ insurer });
});

router.patch('/:id', requireRole('owner', 'manager'), async (req, res) => {
  assertId(req.params.id);
  const insurer = await Insurer.findByIdAndUpdate(req.params.id, pick(req.body, EDITABLE), { new: true, runValidators: true });
  if (!insurer) throw new HttpError(404, 'Insurer not found');
  await audit(req, 'update', 'Insurer', insurer._id, `Updated insurer ${insurer.name}`);
  res.json({ insurer });
});

/** Teach the matcher a new spelling: POST { alias: "MEDIBNAK PVT" } */
router.post('/:id/aliases', requireRole('owner', 'manager'), async (req, res) => {
  assertId(req.params.id);
  requireFields(req.body, ['alias']);
  const alias = String(req.body.alias).toUpperCase().trim();
  const insurer = await Insurer.findByIdAndUpdate(req.params.id, { $addToSet: { aliases: alias } }, { new: true });
  if (!insurer) throw new HttpError(404, 'Insurer not found');
  await audit(req, 'update', 'Insurer', insurer._id, `Added alias "${alias}"`);
  res.json({ insurer });
});

// Products live beside insurers: both are admin-maintained reference data
const products = express.Router();

products.get('/', async (req, res) => {
  const filter = req.query.all === 'true' ? {} : { active: true };
  if (req.query.line) filter.line = req.query.line;
  res.json({ products: await Product.find(filter).sort({ line: 1, name: 1 }) });
});

products.post('/', requireRole('owner', 'manager'), async (req, res) => {
  requireFields(req.body, ['code', 'name', 'line']);
  const product = await Product.create(pick(req.body, ['code', 'name', 'line', 'aliases', 'active']));
  await audit(req, 'create', 'Product', product._id, `Created product ${product.name}`);
  res.status(201).json({ product });
});

products.patch('/:id', requireRole('owner', 'manager'), async (req, res) => {
  assertId(req.params.id);
  const product = await Product.findByIdAndUpdate(req.params.id, pick(req.body, ['name', 'line', 'aliases', 'active']), { new: true, runValidators: true });
  if (!product) throw new HttpError(404, 'Product not found');
  await audit(req, 'update', 'Product', product._id, `Updated product ${product.name}`);
  res.json({ product });
});

module.exports = { insurers: router, products };
