/** Load the insurer and product lists into the database (idempotent). */
const Insurer = require('../models/Insurer');
const Product = require('../models/Product');
const insurerList = require('../data/insurers');
const productList = require('../data/products');

async function seedReferenceData() {
  for (const ins of insurerList) {
    await Insurer.updateOne(
      { name: ins.name },
      { $setOnInsert: { name: ins.name, legalName: ins.legalName, lines: ins.lines }, $addToSet: { aliases: { $each: ins.aliases } } },
      { upsert: true },
    );
  }
  for (const p of productList) {
    await Product.updateOne({ code: p.code }, { $setOnInsert: { code: p.code, name: p.name, line: p.line } }, { upsert: true });
  }
  return { insurers: await Insurer.countDocuments(), products: await Product.countDocuments() };
}

module.exports = { seedReferenceData };
