const db = require('../helpers/db');
const { createUser, loginAgent } = require('../helpers/auth');
const { createApp } = require('../../src/app');
const { seedReferenceData } = require('../../src/services/reference');

const app = createApp();
let owner;
let manager;
let staff;

beforeAll(db.connect);
beforeEach(async () => {
  await seedReferenceData();
  owner = await loginAgent(app, await createUser({ role: 'owner' }));
  manager = await loginAgent(app, await createUser({ role: 'manager' }));
  staff = await loginAgent(app, await createUser({ role: 'renewal_employee' }));
});
afterEach(db.clear);
afterAll(db.close);

describe('staff management', () => {
  const body = { name: 'New Person', email: 'new@test.local', password: 'Welcome2026x' };

  test('only the owner creates staff', async () => {
    expect((await staff.post('/api/staff').send(body)).status).toBe(403);
    expect((await manager.post('/api/staff').send(body)).status).toBe(403);
    const res = await owner.post('/api/staff').send(body);
    expect(res.status).toBe(201);
    expect(res.body.data.role).toBe('renewal_employee');
    expect(res.body.data.passwordHash).toBeUndefined();
  });

  test('weak passwords and unknown roles are refused', async () => {
    expect((await owner.post('/api/staff').send({ ...body, password: 'password' })).status).toBe(400);
    expect((await owner.post('/api/staff').send({ ...body, role: 'admin' })).status).toBe(400);
  });

  test('a duplicate email is refused', async () => {
    await owner.post('/api/staff').send(body);
    expect((await owner.post('/api/staff').send(body)).status).toBe(400);
  });

  test('the owner cannot remove their own owner access', async () => {
    const me = await owner.get('/api/auth/me');
    expect((await owner.put(`/api/staff/${me.body.user.id}`).send({ role: 'manager' })).status).toBe(400);
    expect((await owner.delete(`/api/staff/${me.body.user.id}`)).status).toBe(400);
  });

  test('a deactivated member drops out of the team list', async () => {
    const created = await owner.post('/api/staff').send(body);
    await owner.put(`/api/staff/${created.body.data._id}`).send({ isActive: false });
    const team = await staff.get('/api/staff/team');
    expect(team.status).toBe(200);
    expect(team.body.data.map((u) => u.email)).not.toContain('new@test.local');
    expect(team.body.data).toHaveLength(3);
  });
});

describe('manager-only areas', () => {
  test.each(['/api/imports', '/api/customers/cross-sell', '/api/audit', '/api/contact'])('%s is closed to renewal staff', async (path) => {
    expect((await staff.get(path)).status).toBe(403);
    expect((await manager.get(path)).status).toBe(200);
  });

  test('every admin route needs a login', async () => {
    const request = require('supertest');
    for (const path of ['/api/policies', '/api/customers', '/api/claims', '/api/collections', '/api/dashboard/stats', '/api/leads']) {
      // eslint-disable-next-line no-await-in-loop
      expect((await request(app).get(path)).status).toBe(401);
    }
  });
});

describe('insurers and products', () => {
  test('everyone can read the insurer list', async () => {
    const res = await staff.get('/api/insurers');
    expect(res.status).toBe(200);
    expect(res.body.insurers.find((i) => i.name === 'Medibank Private')).toBeTruthy();
  });

  test('only managers add insurers and aliases', async () => {
    expect((await staff.post('/api/insurers').send({ name: 'Real Insurance', lines: ['LIFE_PA'] })).status).toBe(403);
    const created = await manager.post('/api/insurers').send({ name: 'Real Insurance', lines: ['LIFE_PA'] });
    expect(created.status).toBe(201);
    const alias = await manager.post(`/api/insurers/${created.body.insurer._id}/aliases`).send({ alias: 'real ins' });
    expect(alias.body.insurer.aliases).toContain('REAL INS');
  });

  test('products are listed by line', async () => {
    const res = await staff.get('/api/products?line=MOTOR');
    expect(res.status).toBe(200);
    expect(res.body.products.length).toBeGreaterThan(5);
  });
});

describe('public enquiry form', () => {
  test('anyone can send an enquiry and managers see it with the consent choice', async () => {
    const request = require('supertest');
    const sent = await request(app).post('/api/contact').send({ name: 'Jo Citizen', phone: '0491570156', message: 'Car quote please', marketingConsent: true });
    expect(sent.status).toBe(201);
    const list = await manager.get('/api/contact');
    expect(list.body.data[0]).toMatchObject({ name: 'Jo Citizen', marketingConsent: true });
  });

  test('missing fields are refused', async () => {
    const request = require('supertest');
    expect((await request(app).post('/api/contact').send({ name: 'Jo' })).status).toBe(400);
  });
});
