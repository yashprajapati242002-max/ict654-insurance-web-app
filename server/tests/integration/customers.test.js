const db = require('../helpers/db');
const { createUser, loginAgent } = require('../helpers/auth');
const { createApp } = require('../../src/app');
const AuditLog = require('../../src/models/AuditLog');

const app = createApp();
let staff;
let admin;

beforeAll(db.connect);
beforeEach(async () => {
  staff = await loginAgent(app, await createUser({ role: 'staff' }));
  admin = await loginAgent(app, await createUser({ role: 'admin' }));
});
afterEach(db.clear);
afterAll(db.close);

describe('customers', () => {
  test('creating a customer cleans the name and phones and joins the family', async () => {
    const res = await staff.post('/api/customers').send({ fullName: 'MRS  fatima linda ABOUD', familyCode: 'ail', phones: ['0755508725, 0412 345 678'] });
    expect(res.status).toBe(201);
    const c = res.body.customer;
    expect(c).toMatchObject({ fullName: 'Fatima Linda Aboud', title: 'MRS', nameKey: 'FATIMA LINDA ABOUD', isBusiness: false });
    expect(c.phones.map((p) => p.e164)).toEqual(['+61755508725', '+61412345678']);
    const second = await staff.post('/api/customers').send({ fullName: 'Ahmad Aboud', familyCode: 'AIL' });
    expect(second.body.customer.family).toBe(c.family);
  });

  test('business names are detected', async () => {
    const res = await staff.post('/api/customers').send({ fullName: 'KINGFISHER TILING & CO' });
    expect(res.body.customer.isBusiness).toBe(true);
  });

  test('search by name and phone', async () => {
    await staff.post('/api/customers').send({ fullName: 'Kasun Nair', phones: ['0255507541'] });
    await staff.post('/api/customers').send({ fullName: 'Mei Yip', phones: ['0355501310'] });
    expect((await staff.get('/api/customers?q=nair')).body.customers.map((c) => c.fullName)).toEqual(['Kasun Nair']);
    expect((await staff.get('/api/customers?q=0355501310')).body.customers.map((c) => c.fullName)).toEqual(['Mei Yip']);
  });

  test('regex characters in a search are treated as text', async () => {
    const res = await staff.get('/api/customers?q=(.*');
    expect(res.status).toBe(200);
  });

  test('viewing a customer is audited and shows relatives', async () => {
    const a = await staff.post('/api/customers').send({ fullName: 'Nuwan Thapa', familyCode: 'TVJ1' });
    await staff.post('/api/customers').send({ fullName: 'Mandeep Thapa', familyCode: 'TVJ1' });
    const res = await staff.get(`/api/customers/${a.body.customer._id}`);
    expect(res.status).toBe(200);
    expect(res.body.relatives.map((r) => r.fullName)).toEqual(['Mandeep Thapa']);
    expect(await AuditLog.countDocuments({ action: 'view', entity: 'Customer', entityId: a.body.customer._id })).toBe(1);
  });

  test('update and invalid ids', async () => {
    const a = await staff.post('/api/customers').send({ fullName: 'Old Name' });
    const res = await staff.patch(`/api/customers/${a.body.customer._id}`).send({ fullName: 'New Name', notes: 'Prefers calls after 5pm' });
    expect(res.body.customer.fullName).toBe('New Name');
    expect((await staff.get('/api/customers/not-an-id')).status).toBe(400);
    expect((await staff.get('/api/customers/64b000000000000000000000')).status).toBe(404);
  });

  test('only admins deactivate customers', async () => {
    const a = await staff.post('/api/customers').send({ fullName: 'Someone' });
    expect((await staff.delete(`/api/customers/${a.body.customer._id}`)).status).toBe(403);
    const res = await admin.delete(`/api/customers/${a.body.customer._id}`);
    expect(res.body.customer.active).toBe(false);
  });

  test('families list and detail', async () => {
    await staff.post('/api/customers').send({ fullName: 'A Member', familyCode: 'FJ2' });
    const list = await staff.get('/api/families?q=fj');
    expect(list.body.families[0].code).toBe('FJ2');
    const detail = await staff.get(`/api/families/${list.body.families[0]._id}`);
    expect(detail.body.members).toHaveLength(1);
  });

  test('requests without a login are refused', async () => {
    const request = require('supertest');
    expect((await request(app).get('/api/customers')).status).toBe(401);
  });
});
