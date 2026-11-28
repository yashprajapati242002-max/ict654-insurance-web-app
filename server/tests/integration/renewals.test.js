const db = require('../helpers/db');
const { createUser, loginAgent } = require('../helpers/auth');
const { createApp } = require('../../src/app');
const { seedReferenceData } = require('../../src/services/reference');
const Product = require('../../src/models/Product');
const Insurer = require('../../src/models/Insurer');
const Renewal = require('../../src/models/Renewal');
const Policy = require('../../src/models/Policy');
const { addDays, today } = require('../../src/utils/dates');

const app = createApp();
let staff;
let staffUser;
let other;

beforeAll(db.connect);
beforeEach(async () => {
  await seedReferenceData();
  staffUser = await createUser({ role: 'staff', name: 'Sam Staff' });
  other = await createUser({ role: 'staff', name: 'Other Staff' });
  staff = await loginAgent(app, staffUser);
});
afterEach(db.clear);
afterAll(db.close);

async function makePolicy({ dueInDays = 20, assignTo } = {}) {
  const customer = (await staff.post('/api/customers').send({ fullName: 'Kasun Nair', familyCode: 'NZ1', phones: ['0255507541'] })).body.customer;
  const product = await Product.findOne({ code: 'HEALTH_HOSPITAL_EXTRAS' });
  const insurer = await Insurer.findOne({ name: 'Medibank Private' });
  const created = await staff.post('/api/policies').send({ customer: customer._id, product: product._id, insurer: insurer._id, premium: 2400, renewalMonth: '2026-01-01' });
  expect(created.status).toBe(201);
  const renewal = await Renewal.findOne({ policy: created.body.policy._id });
  renewal.dueDate = addDays(today(), dueInDays);
  if (assignTo !== undefined) renewal.assignedTo = assignTo;
  await renewal.save();
  return { customer, policy: created.body.policy, renewal };
}

describe('policies', () => {
  test('a manual policy gets a renewal assigned to its creator', async () => {
    const { renewal, policy } = await makePolicy();
    expect(String(renewal.assignedTo)).toBe(String(staffUser._id));
    expect(policy.line).toBe('HEALTH');
    const list = await staff.get('/api/policies?line=HEALTH');
    expect(list.body.total).toBe(1);
    const detail = await staff.get(`/api/policies/${policy._id}`);
    expect(detail.body.renewals).toHaveLength(1);
  });

  test('bad renewal month is refused', async () => {
    const customer = (await staff.post('/api/customers').send({ fullName: 'X' })).body.customer;
    const product = await Product.findOne();
    const res = await staff.post('/api/policies').send({ customer: customer._id, product: product._id, renewalMonth: 'soon' });
    expect(res.status).toBe(400);
  });
});

describe('renewal pipeline', () => {
  test('assign, contact, quote and renew; the next year is created', async () => {
    const { renewal, policy } = await makePolicy();
    let res = await staff.patch(`/api/renewals/${renewal._id}`).send({ assignedTo: String(other._id) });
    expect(res.body.renewal.assignedToName).toBe('Other Staff');
    res = await staff.patch(`/api/renewals/${renewal._id}`).send({ status: 'contacted', note: 'Left a voicemail' });
    expect(res.body.renewal.status).toBe('contacted');
    res = await staff.patch(`/api/renewals/${renewal._id}`).send({ status: 'quoted', premium: 2550 });
    res = await staff.patch(`/api/renewals/${renewal._id}`).send({ status: 'renewed' });
    expect(res.status).toBe(200);
    expect(res.body.next).toBeTruthy();
    expect(new Date(res.body.next.dueDate).getUTCFullYear()).toBe(new Date(renewal.dueDate).getUTCFullYear() + 1);
    expect((await Policy.findById(policy._id)).premium).toBe(2550);
    const history = (await Renewal.findById(renewal._id)).history.map((h) => h.action);
    expect(history).toEqual(['created', 'assigned', 'status', 'status', 'status']);
  });

  test('a closed renewal cannot be re-opened', async () => {
    const { renewal } = await makePolicy();
    await staff.patch(`/api/renewals/${renewal._id}`).send({ status: 'renewed' });
    expect((await staff.patch(`/api/renewals/${renewal._id}`).send({ status: 'contacted' })).status).toBe(409);
  });

  test('lapsing needs a reason and marks the policy lapsed', async () => {
    const { renewal, policy } = await makePolicy();
    expect((await staff.patch(`/api/renewals/${renewal._id}`).send({ status: 'lapsed' })).status).toBe(400);
    const res = await staff.patch(`/api/renewals/${renewal._id}`).send({ status: 'lapsed', note: 'Moved overseas' });
    expect(res.status).toBe(200);
    expect((await Policy.findById(policy._id)).status).toBe('lapsed');
  });

  test('invalid status and premium are refused', async () => {
    const { renewal } = await makePolicy();
    expect((await staff.patch(`/api/renewals/${renewal._id}`).send({ status: 'won' })).status).toBe(400);
    expect((await staff.patch(`/api/renewals/${renewal._id}`).send({ premium: -5 })).status).toBe(400);
  });

  test('filters: open, mine, due within days', async () => {
    await makePolicy({ dueInDays: 10 });
    await makePolicy({ dueInDays: 90, assignTo: other._id });
    expect((await staff.get('/api/renewals?status=open')).body.total).toBe(2);
    expect((await staff.get('/api/renewals?mine=true')).body.total).toBe(1);
    expect((await staff.get('/api/renewals?withinDays=30')).body.total).toBe(1);
  });
});

describe('reminders', () => {
  test('30/14/7 day reminders show and can be ticked off', async () => {
    const { renewal } = await makePolicy({ dueInDays: 12 });
    await makePolicy({ dueInDays: 60 });
    let res = await staff.get('/api/renewals/reminders?mine=true');
    expect(res.body.total).toBe(1);
    expect(res.body.reminders[0].reminder.stage).toBe(14);
    expect((await staff.post(`/api/renewals/${renewal._id}/reminders/14`)).status).toBe(200);
    res = await staff.get('/api/renewals/reminders?mine=true');
    expect(res.body.total).toBe(0);
    expect((await Renewal.findById(renewal._id)).remindersDone.sort()).toEqual([14, 30]);
  });

  test('only 30, 14 or 7', async () => {
    const { renewal } = await makePolicy();
    expect((await staff.post(`/api/renewals/${renewal._id}/reminders/5`)).status).toBe(400);
  });
});
