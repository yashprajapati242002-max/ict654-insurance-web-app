const db = require('../helpers/db');
const { createUser, loginAgent } = require('../helpers/auth');
const { createApp } = require('../../src/app');
const AuditLog = require('../../src/models/AuditLog');
const Policy = require('../../src/models/Policy');

const app = createApp();
let staff;
let manager;
let claims;

beforeAll(db.connect);
beforeEach(async () => {
  staff = await loginAgent(app, await createUser({ role: 'renewal_employee' }));
  manager = await loginAgent(app, await createUser({ role: 'manager' }));
  claims = await loginAgent(app, await createUser({ role: 'claim_employee' }));
});
afterEach(db.clear);
afterAll(db.close);

const add = (agent, body) => agent.post('/api/customers').send({ phone: '0412345678', ...body });

describe('customers', () => {
  test('creating a customer cleans the name and phones and keeps the group code', async () => {
    const res = await add(staff, { name: 'MRS  fatima linda ABOUD', groupCode: 'ail', phone: '0755508725, 0412 345 678' });
    expect(res.status).toBe(201);
    const c = res.body.data;
    expect(c).toMatchObject({ name: 'Fatima Linda Aboud', title: 'MRS', nameKey: 'FATIMA LINDA ABOUD', isBusiness: false, groupCode: 'AIL', phone: '0755508725' });
    expect(c.phones.map((p) => p.e164)).toEqual(['+61755508725', '+61412345678']);
  });

  test('name and phone are required', async () => {
    expect((await staff.post('/api/customers').send({ name: 'No Phone' })).status).toBe(400);
  });

  test('business names are detected', async () => {
    const res = await add(staff, { name: 'KINGFISHER TILING & CO' });
    expect(res.body.data.isBusiness).toBe(true);
  });

  test('search by name and phone', async () => {
    await add(staff, { name: 'Kasun Nair', phone: '0255507541' });
    await add(staff, { name: 'Mei Yip', phone: '0355501310' });
    expect((await staff.get('/api/customers?search=nair')).body.data.map((c) => c.name)).toEqual(['Kasun Nair']);
    expect((await staff.get('/api/customers?search=0355501310')).body.data.map((c) => c.name)).toEqual(['Mei Yip']);
  });

  test('regex characters in a search are treated as text', async () => {
    const res = await staff.get('/api/customers?search=(.*');
    expect(res.status).toBe(200);
  });

  test('viewing a customer is audited and shows policies and the rest of the group', async () => {
    const a = await add(staff, { name: 'Nuwan Thapa', groupCode: 'TVJ1' });
    await add(staff, { name: 'Mandeep Thapa', groupCode: 'TVJ1' });
    const id = a.body.data._id;
    const pol = await staff.post('/api/policies').send({ customerId: id, type: 'pa', company: 'TAL', policyNumber: 'TAL-1', premium: 410, startDate: '2026-03-01', endDate: '2027-03-01' });
    expect(pol.status).toBe(201);
    const res = await staff.get(`/api/customers/${id}`);
    expect(res.status).toBe(200);
    expect(res.body.data.relatives.map((r) => r.name)).toEqual(['Mandeep Thapa']);
    expect(res.body.data.policies.map((p) => p.policyNumber)).toEqual(['TAL-1']);
    expect(await AuditLog.countDocuments({ action: 'view', entity: 'Customer', entityId: id })).toBe(1);
  });

  test('update and invalid ids', async () => {
    const a = await add(staff, { name: 'Old Name' });
    const res = await staff.put(`/api/customers/${a.body.data._id}`).send({ name: 'New Name', notes: 'Prefers calls after 5pm' });
    expect(res.body.data.name).toBe('New Name');
    expect((await staff.get('/api/customers/not-an-id')).status).toBe(400);
    expect((await staff.get('/api/customers/64b000000000000000000000')).status).toBe(404);
  });

  test('claim staff can read customers but not edit them', async () => {
    const a = await add(staff, { name: 'Someone' });
    expect((await claims.get(`/api/customers/${a.body.data._id}`)).status).toBe(200);
    expect((await claims.put(`/api/customers/${a.body.data._id}`).send({ name: 'X' })).status).toBe(403);
  });

  test('only managers delete customers, and their policies go with them', async () => {
    const a = await add(staff, { name: 'Someone' });
    const id = a.body.data._id;
    await staff.post('/api/policies').send({ customerId: id, type: 'motor_4w', company: 'AAMI', policyNumber: 'AAMI-1', premium: 600, startDate: '2026-01-01', endDate: '2027-01-01' });
    expect((await staff.delete(`/api/customers/${id}`)).status).toBe(403);
    expect((await manager.delete(`/api/customers/${id}`)).status).toBe(200);
    expect(await Policy.countDocuments({ customerId: id })).toBe(0);
  });

  test('cross-sell lists group gaps for managers', async () => {
    const a = await add(staff, { name: 'Health Only' });
    await staff.post('/api/policies').send({ customerId: a.body.data._id, type: 'health', company: 'Bupa', policyNumber: 'BUPA-1', premium: 2400, startDate: '2026-01-01', endDate: '2027-01-01' });
    const res = await manager.get('/api/customers/cross-sell');
    expect(res.body.data.healthNoMotor.map((c) => c.name)).toEqual(['Health Only']);
  });

  test('requests without a login are refused', async () => {
    const request = require('supertest');
    expect((await request(app).get('/api/customers')).status).toBe(401);
  });
});
