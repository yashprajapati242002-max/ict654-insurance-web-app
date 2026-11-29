const request = require('supertest');
const db = require('../helpers/db');
const { createUser, loginAgent } = require('../helpers/auth');
const { buildWorkbook } = require('../helpers/workbook');
const { createApp } = require('../../src/app');
const { seedReferenceData } = require('../../src/services/reference');
const Customer = require('../../src/models/Customer');
const Policy = require('../../src/models/Policy');

const app = createApp();
let manager;
let staff;
let workbook;

beforeAll(async () => {
  await db.connect();
  workbook = await buildWorkbook();
});
beforeEach(async () => {
  await seedReferenceData();
  await createUser({ role: 'renewal_employee', name: 'Mohammed Ashraf Ali', registerAliases: ['COOPER', 'COOPRE'] });
  manager = await loginAgent(app, await createUser({ role: 'manager' }));
  staff = await loginAgent(app, await createUser({ role: 'renewal_employee' }));
});
afterEach(db.clear);
afterAll(db.close);

const upload = (agent, url, buffer = workbook, name = 'register.xlsx') => agent.post(url).attach('file', buffer, name);

describe('import preview', () => {
  test('shows what would be imported without writing anything', async () => {
    const res = await upload(manager, '/api/imports/preview');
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
    const res = await upload(manager, '/api/imports/preview', Buffer.from('a,b'), 'data.csv');
    expect(res.status).toBe(400);
  });

  test('a broken workbook gives a clear error', async () => {
    const res = await upload(manager, '/api/imports/preview', Buffer.from('not a zip'), 'broken.xlsx');
    expect(res.status).toBe(400);
    expect(res.body.error).toMatch(/could not be read/);
  });

  test('no file attached', async () => {
    expect((await manager.post('/api/imports/preview')).status).toBe(400);
  });
});

describe('import commit', () => {
  test('creates customers by group and policies with an end date, insurer and owner', async () => {
    const res = await upload(manager, '/api/imports');
    expect(res.status).toBe(201);
    expect(res.body.summary.created).toMatchObject({ policies: 8, updatedPolicies: 0, skippedNoMonth: 0 });
    expect(await Customer.countDocuments()).toBe(8);
    expect(await Policy.countDocuments()).toBe(8);

    const ahmad = await Customer.findOne({ nameKey: 'AHMAD OLIVER ABOUD' });
    expect(ahmad.groupCode).toBe('AIL');
    expect(ahmad.phone).toBe('0755508725');
    const policy = await Policy.findOne({ customerId: ahmad._id }).populate('assignedTo');
    expect(policy).toMatchObject({ type: 'health', company: 'Medibank Private', premium: 9158 });
    expect(policy.assignedTo.name).toBe('Mohammed Ashraf Ali');
    expect(policy.policyNumber).toMatch(/^PN-[0-9A-F]{8}$/);
    expect(policy.flags).toContain('Renewal day estimated');
    expect(policy.endDate.getUTCDate()).toBeLessThanOrEqual(28);
    expect(policy.startDate.getUTCFullYear()).toBe(policy.endDate.getUTCFullYear() - 1);
    expect(policy.renewalHistory[0].action).toBe('imported');

    const unknown = await Policy.findOne({ insurerRaw: 'ACME MUTUAL' });
    expect(unknown.insurerMatch).toBe('unmapped');
    expect(unknown.company).toBe('Other');
  });

  test('rows without a group code get their own group', async () => {
    await upload(manager, '/api/imports');
    const biz = await Customer.findOne({ nameKey: 'KINGFISHER TILING & CO' });
    expect(biz.groupCode).toMatch(/^NG-/);
    expect(biz.isBusiness).toBe(true);
  });

  test('importing the same file twice does not duplicate anything and keeps renewal work', async () => {
    await upload(manager, '/api/imports');
    const p = await Policy.findOne({ insurerRaw: 'ACME MUTUAL' });
    p.renewalStatus = 'called';
    await p.save();
    const again = await upload(manager, '/api/imports');
    expect(again.body.summary.created).toMatchObject({ policies: 0, updatedPolicies: 8 });
    expect(await Customer.countDocuments()).toBe(8);
    expect(await Policy.countDocuments()).toBe(8);
    expect((await Policy.findById(p._id)).renewalStatus).toBe('called');
  });

  test('history and the error report CSV', async () => {
    const done = await upload(manager, '/api/imports');
    const list = await manager.get('/api/imports');
    expect(list.body.batches).toHaveLength(1);
    const csv = await manager.get(`/api/imports/${done.body.batchId}/issues.csv`);
    expect(csv.status).toBe(200);
    expect(csv.headers['content-type']).toMatch(/text\/csv/);
    expect(csv.text.split('\n')[0]).toBe('level,sheet,row,field,message');
    expect(csv.text).toMatch(/"error","Sheet1","9","Holder"/);
  });

  test('imported customers are searchable by any of their numbers', async () => {
    await upload(manager, '/api/imports');
    const res = await staff.get('/api/customers?search=0870101896');
    expect(res.body.data.map((c) => c.name)).toContain('Mandeep Mason Thapa');
  });

  test('the policies imported show up on the renewals screen', async () => {
    await upload(manager, '/api/imports');
    const res = await staff.get('/api/policies?limit=100');
    expect(res.status).toBe(200);
    expect(res.body.data).toHaveLength(8);
  });
});

describe('without login', () => {
  test('is refused', async () => {
    expect((await request(app).post('/api/imports/preview')).status).toBe(401);
  });
});
