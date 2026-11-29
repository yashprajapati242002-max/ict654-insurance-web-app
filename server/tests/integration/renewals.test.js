const db = require('../helpers/db');
const { createUser, loginAgent } = require('../helpers/auth');
const { createApp } = require('../../src/app');
const Policy = require('../../src/models/Policy');
const Commission = require('../../src/models/Commission');
const { expirePastDue } = require('../../src/services/expiry');

const app = createApp();
let staff;
let manager;
let claimsStaff;
let collector;
let customer;

beforeAll(db.connect);
beforeEach(async () => {
  staff = await loginAgent(app, await createUser({ role: 'renewal_employee', name: 'Sam Staff' }));
  manager = await loginAgent(app, await createUser({ role: 'manager' }));
  claimsStaff = await loginAgent(app, await createUser({ role: 'claim_employee' }));
  collector = await loginAgent(app, await createUser({ role: 'collection_employee' }));
  customer = (await staff.post('/api/customers').send({ name: 'Kasun Nair', groupCode: 'NZ1', phone: '0255507541', email: 'kasun@example.test' })).body.data;
});
afterEach(db.clear);
afterAll(db.close);

const daysFromNow = (n) => {
  const d = new Date();
  d.setDate(d.getDate() + n);
  return d.toISOString();
};

async function makePolicy({ endInDays = 5, company = 'Bupa', type = 'health', number = `POL-${Math.random().toString(36).slice(2, 8)}` } = {}) {
  const res = await staff.post('/api/policies').send({
    customerId: customer._id, type, company, policyNumber: number, premium: 2400, startDate: daysFromNow(endInDays - 365), endDate: daysFromNow(endInDays),
  });
  expect(res.status).toBe(201);
  return res.body.data;
}

describe('policies', () => {
  test('a policy needs its type, insurer, number, dates and premium', async () => {
    const res = await staff.post('/api/policies').send({ customerId: customer._id, type: 'health' });
    expect(res.status).toBe(400);
  });

  test('an unknown department is refused', async () => {
    const res = await staff.post('/api/policies').send({ customerId: customer._id, type: 'boat', company: 'Bupa', policyNumber: 'X1', premium: 1, startDate: daysFromNow(-1), endDate: daysFromNow(300) });
    expect(res.status).toBe(400);
  });

  test('search finds a policy by customer phone or policy number', async () => {
    const p = await makePolicy({ number: 'BUPA-77' });
    expect((await staff.get('/api/policies?search=0255507541')).body.data.map((x) => x._id)).toEqual([p._id]);
    expect((await staff.get('/api/policies?search=bupa-77')).body.data.map((x) => x._id)).toEqual([p._id]);
  });

  test('only managers delete policies', async () => {
    const p = await makePolicy();
    expect((await staff.delete(`/api/policies/${p._id}`)).status).toBe(403);
    expect((await manager.delete(`/api/policies/${p._id}`)).status).toBe(200);
  });
});

describe('renewal tabs', () => {
  test('policies land in the right tab by days left', async () => {
    await makePolicy({ endInDays: 1, number: 'URG' });
    await makePolicy({ endInDays: 10, number: 'SOON' });
    await makePolicy({ endInDays: 20, number: 'UP' });
    await makePolicy({ endInDays: 60, number: 'LATER' });
    const res = await staff.get('/api/policies/renewals');
    expect(res.status).toBe(200);
    const nums = (tab) => res.body.data[tab].map((p) => p.policyNumber);
    expect(nums('urgent')).toEqual(['URG']);
    expect(nums('twoday')).toEqual(['URG']);
    expect(nums('soon')).toEqual(['SOON']);
    expect(nums('upcoming')).toEqual(['UP']);
    expect(nums('later')).toEqual(['LATER']);
    const stats = await staff.get('/api/policies/renewal-stats');
    expect(stats.body.data).toMatchObject({ urgentCount: 1, soonCount: 1, upcomingCount: 1, laterCount: 1, premiumAtRisk: 9600 });
  });

  test('past-due active policies are marked expired and shown in the expired tab', async () => {
    await makePolicy({ endInDays: -3, number: 'OLD' });
    expect(await expirePastDue()).toBe(1);
    const res = await staff.get('/api/policies/renewals?tab=expired');
    expect(res.body.data.map((p) => p.policyNumber)).toEqual(['OLD']);
  });
});

describe('working a renewal', () => {
  test('changing the renewal status records history and assigns the caller', async () => {
    const p = await makePolicy();
    const res = await staff.patch(`/api/policies/${p._id}/renewal-status`).send({ renewalStatus: 'called', renewalNote: 'Will call back Friday' });
    expect(res.status).toBe(200);
    expect(res.body.data.renewalStatus).toBe('called');
    expect(res.body.data.assignedToName).toBe('Sam Staff');
    expect(res.body.data.renewalHistory.map((h) => h.action)).toEqual(['created', 'status', 'note']);
  });

  test('an unknown renewal status is refused', async () => {
    const p = await makePolicy();
    expect((await staff.patch(`/api/policies/${p._id}/renewal-status`).send({ renewalStatus: 'maybe' })).status).toBe(400);
  });

  test('renewing creates the next policy and keeps the old one as renewed', async () => {
    const p = await makePolicy({ endInDays: 5 });
    const res = await staff.post(`/api/policies/${p._id}/renew-new`).send({ policyNumber: 'BUPA-2027', premium: 2550 });
    expect(res.status).toBe(201);
    expect(res.body.data).toMatchObject({ policyNumber: 'BUPA-2027', premium: 2550, status: 'active', company: 'Bupa' });
    expect(new Date(res.body.data.startDate).getTime()).toBe(new Date(p.endDate).getTime());
    expect((await Policy.findById(p._id)).status).toBe('renewed');
  });

  test('a renewal needs the new policy number', async () => {
    const p = await makePolicy();
    expect((await staff.post(`/api/policies/${p._id}/renew-new`).send({})).status).toBe(400);
  });

  test('an email reminder is recorded, and needs an email on file', async () => {
    const p = await makePolicy();
    const res = await staff.post(`/api/policies/${p._id}/remind`);
    expect(res.status).toBe(200);
    expect((await Policy.findById(p._id)).renewalReminderSent).toBe(true);
    const noEmail = (await staff.post('/api/customers').send({ name: 'No Email', phone: '0412345678' })).body.data;
    const p2 = (await staff.post('/api/policies').send({ customerId: noEmail._id, type: 'pa', company: 'TAL', policyNumber: 'TAL-9', premium: 100, startDate: daysFromNow(-300), endDate: daysFromNow(65) })).body.data;
    expect((await staff.post(`/api/policies/${p2._id}/remind`)).status).toBe(400);
  });
});

describe('commissions', () => {
  test('Medibank policies get agent, override and contest entries; NRMA gets one; others none', async () => {
    await makePolicy({ company: 'Medibank Private' });
    await makePolicy({ company: 'NRMA Insurance', type: 'motor_4w' });
    await makePolicy({ company: 'Bupa' });
    const types = (await Commission.find().sort({ commissionType: 1 })).map((c) => `${c.company}:${c.commissionType}`);
    expect(types).toEqual(['Medibank Private:ado', 'Medibank Private:agent', 'Medibank Private:contest', 'NRMA Insurance:standard']);
  });
});

describe('claims and collections', () => {
  test('claim staff log claims; renewal staff cannot see them', async () => {
    const p = await makePolicy();
    const res = await claimsStaff.post('/api/claims').send({ customerId: customer._id, policyId: p._id, claimType: 'Hospital admission', dateOfClaim: daysFromNow(-2), claimAmount: 1800 });
    expect(res.status).toBe(201);
    expect((await claimsStaff.get('/api/claims')).body.data).toHaveLength(1);
    expect((await staff.get('/api/claims')).status).toBe(403);
  });

  test('collection staff record payments with Australian payment modes', async () => {
    const p = await makePolicy();
    const ok = await collector.post('/api/collections').send({ customerId: customer._id, policyId: p._id, amount: 2400, mode: 'bpay' });
    expect(ok.status).toBe(201);
    const bad = await collector.post('/api/collections').send({ customerId: customer._id, policyId: p._id, amount: 2400, mode: 'upi' });
    expect(bad.status).toBe(400);
    expect((await staff.get('/api/collections')).status).toBe(403);
  });
});

describe('dashboard', () => {
  test('managers get the headline numbers', async () => {
    await makePolicy({ endInDays: 3 });
    const res = await manager.get('/api/dashboard/stats');
    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
  });
});
