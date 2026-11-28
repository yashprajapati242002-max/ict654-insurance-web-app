const db = require('../helpers/db');
const { createUser, loginAgent } = require('../helpers/auth');
const { buildWorkbook } = require('../helpers/workbook');
const { createApp } = require('../../src/app');
const { seedReferenceData } = require('../../src/services/reference');
const Lead = require('../../src/models/Lead');
const Consent = require('../../src/models/Consent');
const AuditLog = require('../../src/models/AuditLog');

const app = createApp();
let admin;
let staff;
let staffUser;

beforeAll(db.connect);
beforeEach(async () => {
  await seedReferenceData();
  admin = await loginAgent(app, await createUser({ role: 'admin' }));
  staffUser = await createUser({ role: 'staff', name: 'Sam Staff' });
  staff = await loginAgent(app, staffUser);
  await admin.post('/api/imports').attach('file', await buildWorkbook(), 'register.xlsx');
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
    expect(list.body.leads.length).toBeGreaterThan(0);
    const scores = list.body.leads.map((l) => l.score);
    expect([...scores].sort((a, b) => b - a)).toEqual(scores);
    for (const l of list.body.leads) {
      expect(l.reasons.length).toBeGreaterThan(0);
      expect(l.rule).toBeTruthy();
    }
    const rules = new Set(list.body.leads.map((l) => l.rule));
    // Family TVJ1: the Nuwans hold PA cover, Mandeep does not
    expect(rules.has('FAMILY_UPSELL')).toBe(true);
  });

  test('fairness report', async () => {
    await staff.post('/api/leads/generate');
    const res = await staff.get('/api/leads/fairness');
    expect(res.status).toBe(200);
    expect(res.body.excludedFromScore).toContain('age');
    expect(res.body.byRegion.rows.length).toBeGreaterThan(0);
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
    expect(res.body.lead.status).toBe('assigned');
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
    expect(ok.body.lead.outcome.result).toBe('sold');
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
    const customer = (await staff.post('/api/customers').send({ fullName: 'Mei Yip' })).body.customer;
    await staff.post('/api/consents').send({ customer: customer._id, channel: 'email', status: 'granted', source: 'Signed form' });
    await staff.post('/api/consents/unsubscribe').send({ customer: customer._id });
    const res = await staff.get(`/api/consents/customer/${customer._id}`);
    expect(res.body.current).toEqual({ phone: 'withdrawn', sms: 'withdrawn', email: 'withdrawn' });
    expect(res.body.history).toHaveLength(4);
  });

  test('bad channel and missing source are refused', async () => {
    const customer = (await staff.post('/api/customers').send({ fullName: 'X' })).body.customer;
    expect((await staff.post('/api/consents').send({ customer: customer._id, channel: 'fax', status: 'granted', source: 'x' })).status).toBe(400);
    expect((await staff.post('/api/consents').send({ customer: customer._id, channel: 'sms', status: 'granted' })).status).toBe(400);
  });
});

describe('dashboard and audit log', () => {
  test('dashboard figures', async () => {
    const res = await staff.get('/api/dashboard');
    expect(res.status).toBe(200);
    expect(res.body.kpis.openRenewals).toBe(8);
    expect(res.body.funnel.map((f) => f.status)).toEqual(['upcoming', 'contacted', 'quoted', 'renewed', 'lapsed']);
    expect(res.body.premiumByInsurer.find((p) => p.insurer === 'Medibank Private').premium).toBe(1228 + 9158);
    expect(res.body.premiumByLine.length).toBeGreaterThan(2);
    expect(res.body.workload.length).toBeGreaterThan(0);
  });

  test('dashboard filters are validated', async () => {
    expect((await staff.get('/api/dashboard?month=2026-13')).status).toBe(400);
    expect((await staff.get('/api/dashboard?month=2027-02')).status).toBe(200);
  });

  test('only admins read the audit log, and customer views are in it', async () => {
    const customer = (await staff.post('/api/customers').send({ fullName: 'Audited Person' })).body.customer;
    await staff.get(`/api/customers/${customer._id}`);
    expect((await staff.get('/api/audit')).status).toBe(403);
    const res = await admin.get(`/api/audit?entity=Customer&entityId=${customer._id}`);
    expect(res.body.entries.map((e) => e.action).sort()).toEqual(['create', 'view']);
    expect(await AuditLog.countDocuments({ action: 'import' })).toBe(1);
  });
});
