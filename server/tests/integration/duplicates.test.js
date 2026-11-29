const db = require('../helpers/db');
const { createUser, loginAgent } = require('../helpers/auth');
const { createApp } = require('../../src/app');
const Policy = require('../../src/models/Policy');
const Customer = require('../../src/models/Customer');

const app = createApp();
let staff;

beforeAll(db.connect);
beforeEach(async () => {
  staff = await loginAgent(app, await createUser());
});
afterEach(db.clear);
afterAll(db.close);

test('near-duplicates in a group are suggested and can be merged, keeping history', async () => {
  const add = async (name, phone) => (await staff.post('/api/customers').send({ name, phone, groupCode: 'TVJ1' })).body.data;
  const a = await add('Nuwan Glenn Thapa', '0870101896');
  const b = await add('Nuwan G Thapa', '0870104914');
  await add('Mandeep Thapa', '0870101896');
  const pol = await staff.post('/api/policies').send({ customerId: b._id, type: 'pa', company: 'TAL', policyNumber: 'TAL-1', premium: 410, startDate: '2026-03-01', endDate: '2027-03-01' });
  expect(pol.status).toBe(201);

  const pairs = (await staff.get('/api/customers/duplicates')).body.data;
  expect(pairs).toHaveLength(1);
  expect(pairs[0].groupCode).toBe('TVJ1');

  const merged = await staff.post(`/api/customers/${b._id}/merge`).send({ into: a._id });
  expect(merged.status).toBe(200);
  expect(merged.body.moved).toMatchObject({ policies: 1 });
  expect(merged.body.data.phones.map((p) => p.e164)).toEqual(['+61870101896', '+61870104914']);
  expect(await Policy.countDocuments({ customerId: a._id })).toBe(1);
  expect((await Customer.findById(b._id)).mergedInto.toString()).toBe(a._id);

  expect((await staff.get('/api/customers/duplicates')).body.data).toHaveLength(0);
  expect((await staff.post(`/api/customers/${b._id}/merge`).send({ into: a._id })).status).toBe(409);
  expect((await staff.post(`/api/customers/${a._id}/merge`).send({ into: a._id })).status).toBe(400);
});
