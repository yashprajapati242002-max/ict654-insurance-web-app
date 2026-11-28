const request = require('supertest');
const db = require('../helpers/db');
const { createUser, loginAgent } = require('../helpers/auth');
const { buildWorkbook } = require('../helpers/workbook');
const { createApp } = require('../../src/app');
const { seedReferenceData } = require('../../src/services/reference');
const Customer = require('../../src/models/Customer');
const Policy = require('../../src/models/Policy');
const Renewal = require('../../src/models/Renewal');
const Family = require('../../src/models/Family');
const { startOfMonth, today } = require('../../src/utils/dates');

const app = createApp();
let admin;
let staff;
let workbook;

beforeAll(async () => {
  await db.connect();
  workbook = await buildWorkbook();
});
beforeEach(async () => {
  await seedReferenceData();
  await createUser({ role: 'staff', name: 'Cooper Nguyen', registerAliases: ['COOPER'] });
  admin = await loginAgent(app, await createUser({ role: 'admin' }));
  staff = await loginAgent(app, await createUser({ role: 'staff' }));
});
afterEach(db.clear);
afterAll(db.close);

const upload = (agent, url, buffer = workbook, name = 'register.xlsx') => agent.post(url).attach('file', buffer, name);

describe('import preview', () => {
  test('shows what would be imported without writing anything', async () => {
    const res = await upload(admin, '/api/imports/preview');
    expect(res.status).toBe(200);
    expect(res.body.summary).toMatchObject({ policies: 8, families: 5, rowsSkipped: 1 });
    expect(res.body.sample.length).toBeGreaterThan(0);
    expect(res.body.issues.some((i) => i.level === 'error')).toBe(true);
    expect(await Policy.countDocuments()).toBe(0);
  });

  test('staff cannot import', async () => {
    expect((await upload(staff, '/api/imports/preview')).status).toBe(403);
  });

  test('only .xlsx files are accepted', async () => {
    const res = await upload(admin, '/api/imports/preview', Buffer.from('a,b'), 'data.csv');
    expect(res.status).toBe(400);
  });

  test('a broken workbook gives a clear error', async () => {
    const res = await upload(admin, '/api/imports/preview', Buffer.from('not a zip'), 'broken.xlsx');
    expect(res.status).toBe(400);
    expect(res.body.error).toMatch(/could not be read/);
  });

  test('no file attached', async () => {
    expect((await admin.post('/api/imports/preview')).status).toBe(400);
  });
});

describe('import commit', () => {
  test('creates families, customers, policies and next renewals', async () => {
    const res = await upload(admin, '/api/imports');
    expect(res.status).toBe(201);
    expect(await Family.countDocuments()).toBe(5);
    expect(await Customer.countDocuments()).toBe(8);
    expect(await Policy.countDocuments()).toBe(8);
    const renewals = await Renewal.find();
    expect(renewals.length).toBe(8);
    const floor = startOfMonth(today());
    expect(renewals.every((r) => r.dueDate >= floor)).toBe(true);

    const ahmad = await Customer.findOne({ nameKey: 'AHMAD OLIVER ABOUD' });
    const renewal = await Renewal.findOne({ customer: ahmad._id }).populate('assignedTo');
    expect(renewal.assignedTo.name).toBe('Cooper Nguyen');
    expect(renewal.premium).toBe(9158);

    const unknown = await Policy.findOne({ insurerRaw: 'ACME MUTUAL' });
    expect(unknown.insurerMatch).toBe('unmapped');
    expect(unknown.insurer).toBeUndefined();
  });

  test('importing the same file twice does not duplicate anything', async () => {
    await upload(admin, '/api/imports');
    await upload(admin, '/api/imports');
    expect(await Customer.countDocuments()).toBe(8);
    expect(await Policy.countDocuments()).toBe(8);
    expect(await Renewal.countDocuments()).toBe(8);
  });

  test('history and the error report CSV', async () => {
    const done = await upload(admin, '/api/imports');
    const list = await admin.get('/api/imports');
    expect(list.body.batches).toHaveLength(1);
    const csv = await admin.get(`/api/imports/${done.body.batchId}/issues.csv`);
    expect(csv.status).toBe(200);
    expect(csv.headers['content-type']).toMatch(/text\/csv/);
    expect(csv.text.split('\n')[0]).toBe('level,sheet,row,field,message');
    expect(csv.text).toMatch(/"error","Sheet1","9","Holder"/);
  });

  test('customers imported from the register are searchable by phone in +61 form', async () => {
    await upload(admin, '/api/imports');
    const res = await staff.get('/api/customers?q=0870104914');
    expect(res.body.customers.map((c) => c.fullName)).toContain('Mandeep Mason Thapa');
  });
});

describe('without login', () => {
  test('is refused', async () => {
    expect((await request(app).post('/api/imports/preview')).status).toBe(401);
  });
});
