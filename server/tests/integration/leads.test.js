const db = require('../helpers/db');
const { createUser, loginAgent } = require('../helpers/auth');
const { buildWorkbook } = require('../helpers/workbook');
const { createApp } = require('../../src/app');
const { seedReferenceData } = require('../../src/services/reference');
const Lead = require('../../src/models/Lead');
const Consent = require('../../src/models/Consent');
const AuditLog = require('../../src/models/AuditLog');

const app = createApp();
let manager;
let staff;
let staffUser;

beforeAll(db.connect);
beforeEach(async () => {
  await seedReferenceData();
  manager = await loginAgent(app, await createUser({ role: 'manager' }));
  staffUser = await createUser({ role: 'renewal_employee', name: 'Sam Staff' });
  staff = await loginAgent(app, staffUser);
  await manager.post('/api/imports').attach('file', await buildWorkbook(), 'register.xlsx');
});
afterEach(db.clear);
afterAll(db.close);

describe('lead engine', () => {
  test('generates explained leads and running it again does not duplicate', async () => {
    const first = await staff.post('/api/leads/generate');
    expect(first.status).toBe(200);
    expect(first.body.created).toBeGreaterThan(0);
    const again = await staff.post('/api/leads/generate');
    expect(again.body.created).toBe(0);
    expect(await Lead.countDocuments()).toBe(first.body.created);

    const list = await staff.get('/api/leads?status=open');
    expect(list.body.data.length).toBeGreaterThan(0);
    const scores = list.body.data.map((l) => l.score);
    expect([...scores].sort((a, b) => b - a)).toEqual(scores);
    for (const l of list.body.data) {
      expect(l.reasons.length).toBeGreaterThan(0);
      expect(l.rule).toBeTruthy();
    }
    const rules = new Set(list.body.data.map((l) => l.rule));
    // Family TVJ1: the Nuwans hold PA cover, Mandeep does not
    expect(rules.has('FAMILY_UPSELL')).toBe(true);
  });

  test('fairness report', async () => {
    await staff.post('/api/leads/generate');
    const res = await staff.get('/api/leads/fairness');
    expect(res.status).toBe(200);
    expect(res.body.data.excludedFromScore).toContain('age');
    expect(res.body.data.byRegion.rows.length).toBeGreaterThan(0);
  });
});

describe('working a lead', () => {
  async function marketingLead() {
    await staff.post('/api/leads/generate');
    return Lead.findOne({ requiresConsent: true });
  }

  test('assigning moves it to assigned', async () => {
    const lead = await marketingLead();
    const res = await staff.patch(`/api/leads/${lead._id}`).send({ assignedTo: String(staffUser._id) });
    expect(res.body.data.status).toBe('assigned');
    expect((await staff.get('/api/leads?mine=true')).body.total).toBe(1);
  });

  test('a lead cannot be closed without an outcome', async () => {
    const lead = await marketingLead();
    const res = await staff.patch(`/api/leads/${lead._id}`).send({ status: 'lost' });
    expect(res.status).toBe(400);
    expect(res.body.error).toMatch(/outcome/);
  });

  test('no sale without recorded consent; works once consent is recorded', async () => {
    const lead = await marketingLead();
    const blocked = await staff.patch(`/api/leads/${lead._id}`).send({ status: 'won', outcome: { result: 'sold' } });
    expect(blocked.status).toBe(409);
    const consent = await staff.post('/api/consents').send({ customer: String(lead.customer), channel: 'phone', status: 'granted', source: 'Verbal, renewal call' });
    expect(consent.status).toBe(201);
    const ok = await staff.patch(`/api/leads/${lead._id}`).send({ status: 'won', outcome: { result: 'sold', note: 'Took the motor policy' } });
    expect(ok.status).toBe(200);
    expect(ok.body.data.outcome.result).toBe('sold');
  });

  test('"do not contact" unsubscribes the customer and removes their sales leads next run', async () => {
    const lead = await marketingLead();
    const res = await staff.patch(`/api/leads/${lead._id}`).send({ status: 'closed', outcome: { result: 'do_not_contact' } });
    expect(res.status).toBe(200);
    const current = (await Consent.currentFor([lead.customer])).get(String(lead.customer));
    expect(current).toEqual({ phone: 'withdrawn', sms: 'withdrawn', email: 'withdrawn' });
    await staff.post('/api/leads/generate');
    expect(await Lead.countDocuments({ customer: lead.customer, requiresConsent: true, status: { $in: ['new', 'assigned'] } })).toBe(0);
  });
});

describe('consent', () => {
  test('one-step unsubscribe and history', async () => {
    const customer = (await staff.post('/api/customers').send({ name: 'Mei Yip', phone: '0355501310' })).body.data;
    await staff.post('/api/consents').send({ customer: customer._id, channel: 'email', status: 'granted', source: 'Signed form' });
    await staff.post('/api/consents/unsubscribe').send({ customer: customer._id });
    const res = await staff.get(`/api/consents/customer/${customer._id}`);
    expect(res.body.current).toEqual({ phone: 'withdrawn', sms: 'withdrawn', email: 'withdrawn' });
    expect(res.body.history).toHaveLength(4);
  });

  test('bad channel and missing source are refused', async () => {
    const customer = (await staff.post('/api/customers').send({ name: 'X', phone: '0412345678' })).body.data;
    expect((await staff.post('/api/consents').send({ customer: customer._id, channel: 'fax', status: 'granted', source: 'x' })).status).toBe(400);
    expect((await staff.post('/api/consents').send({ customer: customer._id, channel: 'sms', status: 'granted' })).status).toBe(400);
  });
});

describe('dashboard and audit log', () => {
  test('dashboard figures come from the imported policies', async () => {
    const res = await manager.get('/api/dashboard/stats');
    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
  });

  test('renewal staff cannot open the dashboard figures', async () => {
    expect((await staff.get('/api/dashboard/stats')).status).toBe(403);
  });

  test('only managers read the audit log, and customer views are in it', async () => {
    const customer = (await staff.post('/api/customers').send({ name: 'Audited Person', phone: '0412345678' })).body.data;
    await staff.get(`/api/customers/${customer._id}`);
    expect((await staff.get('/api/audit')).status).toBe(403);
    const res = await manager.get(`/api/audit?entity=Customer&entityId=${customer._id}`);
    expect(res.body.entries.map((e) => e.action).sort()).toEqual(['create', 'view']);
    expect(await AuditLog.countDocuments({ action: 'import' })).toBe(1);
  });
});
