const db = require('../helpers/db');
const { createUser, loginAgent } = require('../helpers/auth');
const { createApp } = require('../../src/app');
const { seedReferenceData } = require('../../src/services/reference');
const Product = require('../../src/models/Product');
const Policy = require('../../src/models/Policy');
const Customer = require('../../src/models/Customer');

const app = createApp();
let staff;

beforeAll(db.connect);
beforeEach(async () => {
  await seedReferenceData();
  staff = await loginAgent(app, await createUser());
});
afterEach(db.clear);
afterAll(db.close);

test('near-duplicates in a family are suggested and can be merged, keeping history', async () => {
  const a = (await staff.post('/api/customers').send({ fullName: 'Nuwan Glenn Thapa', familyCode: 'TVJ1', phones: ['0870101896'] })).body.customer;
  const b = (await staff.post('/api/customers').send({ fullName: 'Nuwan G Thapa', familyCode: 'TVJ1', phones: ['0870104914'] })).body.customer;
  await staff.post('/api/customers').send({ fullName: 'Mandeep Thapa', familyCode: 'TVJ1' });
  const product = await Product.findOne({ code: 'LIFE_PA' });
  await staff.post('/api/policies').send({ customer: b._id, product: product._id, renewalMonth: '2026-02-01' });

  const pairs = (await staff.get('/api/customers/duplicates')).body.pairs;
  expect(pairs).toHaveLength(1);

  const merged = await staff.post(`/api/customers/${b._id}/merge`).send({ into: a._id });
  expect(merged.status).toBe(200);
  expect(merged.body.moved).toMatchObject({ policies: 1, renewals: 1 });
  expect(merged.body.customer.phones.map((p) => p.e164)).toEqual(['+61870101896', '+61870104914']);
  expect(await Policy.countDocuments({ customer: a._id })).toBe(1);
  expect((await Customer.findById(b._id)).mergedInto.toString()).toBe(a._id);

  expect((await staff.get('/api/customers/duplicates')).body.pairs).toHaveLength(0);
  expect((await staff.post(`/api/customers/${b._id}/merge`).send({ into: a._id })).status).toBe(409);
  expect((await staff.post(`/api/customers/${a._id}/merge`).send({ into: a._id })).status).toBe(400);
});
