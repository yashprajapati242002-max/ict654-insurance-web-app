const db = require('../helpers/db');
const { createUser, loginAgent } = require('../helpers/auth');
const { createApp } = require('../../src/app');
const { seedReferenceData } = require('../../src/services/reference');

const app = createApp();
let admin;
let staff;

beforeAll(db.connect);
beforeEach(async () => {
  await seedReferenceData();
  admin = await loginAgent(app, await createUser({ role: 'admin' }));
  staff = await loginAgent(app, await createUser({ role: 'staff' }));
});
afterEach(db.clear);
afterAll(db.close);

describe('user management', () => {
  test('only admins create users', async () => {
    const body = { name: 'New Person', email: 'new@test.local', password: 'Welcome2026x' };
    expect((await staff.post('/api/users').send(body)).status).toBe(403);
    const res = await admin.post('/api/users').send(body);
    expect(res.status).toBe(201);
    expect(res.body.user.role).toBe('staff');
  });

  test('weak passwords are refused', async () => {
    const res = await admin.post('/api/users').send({ name: 'X', email: 'x@test.local', password: 'password' });
    expect(res.status).toBe(400);
  });

  test('duplicate email is a 409', async () => {
    const body = { name: 'A', email: 'dup@test.local', password: 'Welcome2026x' };
    await admin.post('/api/users').send(body);
    expect((await admin.post('/api/users').send(body)).status).toBe(409);
  });

  test('an admin cannot remove their own admin role', async () => {
    const me = await admin.get('/api/auth/me');
    const res = await admin.patch(`/api/users/${me.body.user.id}`).send({ role: 'staff' });
    expect(res.status).toBe(400);
  });

  test('staff can list active team members', async () => {
    const res = await staff.get('/api/users');
    expect(res.status).toBe(200);
    expect(res.body.users.length).toBe(2);
  });
});

describe('insurers and products', () => {
  test('everyone can read the insurer list', async () => {
    const res = await staff.get('/api/insurers');
    expect(res.status).toBe(200);
    expect(res.body.insurers.find((i) => i.name === 'Medibank Private')).toBeTruthy();
  });

  test('filter by product line', async () => {
    const res = await staff.get('/api/insurers?line=HEALTH');
    expect(res.body.insurers.every((i) => i.lines.includes('HEALTH'))).toBe(true);
  });

  test('only admins add insurers and aliases', async () => {
    expect((await staff.post('/api/insurers').send({ name: 'Real Insurance', lines: ['LIFE_PA'] })).status).toBe(403);
    const created = await admin.post('/api/insurers').send({ name: 'Real Insurance', lines: ['LIFE_PA'] });
    expect(created.status).toBe(201);
    const alias = await admin.post(`/api/insurers/${created.body.insurer._id}/aliases`).send({ alias: 'real ins' });
    expect(alias.body.insurer.aliases).toContain('REAL INS');
  });

  test('products are listed by line', async () => {
    const res = await staff.get('/api/products?line=MOTOR');
    expect(res.status).toBe(200);
    expect(res.body.products.length).toBeGreaterThan(5);
  });
});
