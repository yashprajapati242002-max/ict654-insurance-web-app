const request = require('supertest');
const db = require('../helpers/db');
const { createUser, loginAgent, PASSWORD } = require('../helpers/auth');
const { createApp } = require('../../src/app');
const AuditLog = require('../../src/models/AuditLog');

const app = createApp();

beforeAll(db.connect);
afterEach(db.clear);
afterAll(db.close);

describe('login', () => {
  test('correct password sets an httpOnly cookie and returns the user', async () => {
    const user = await createUser({ role: 'renewal_employee', email: 'sam@test.local' });
    const res = await request(app).post('/api/auth/login').send({ email: 'SAM@test.local', password: PASSWORD });
    expect(res.status).toBe(200);
    expect(res.body.user).toMatchObject({ email: 'sam@test.local', role: 'renewal_employee' });
    expect(res.body.user.passwordHash).toBeUndefined();
    const cookie = res.headers['set-cookie'][0];
    expect(cookie).toMatch(/pn_token=/);
    expect(cookie).toMatch(/HttpOnly/);
    expect(cookie).toMatch(/SameSite=Strict/);
    expect(await AuditLog.countDocuments({ action: 'login', user: user._id })).toBe(1);
  });

  test('wrong password gives a generic 401', async () => {
    await createUser({ email: 'sam@test.local' });
    const res = await request(app).post('/api/auth/login').send({ email: 'sam@test.local', password: 'nope' });
    expect(res.status).toBe(401);
    expect(res.body.error).toBe('Email or password is incorrect');
  });

  test('unknown email gives the same message', async () => {
    const res = await request(app).post('/api/auth/login').send({ email: 'ghost@test.local', password: 'x' });
    expect(res.status).toBe(401);
    expect(res.body.error).toBe('Email or password is incorrect');
  });

  test('missing fields are a 400', async () => {
    const res = await request(app).post('/api/auth/login').send({ email: 'a@b.c' });
    expect(res.status).toBe(400);
  });

  test('five failed attempts lock the account, even with the right password', async () => {
    await createUser({ email: 'sam@test.local' });
    for (let i = 0; i < 4; i += 1) {
      // eslint-disable-next-line no-await-in-loop
      const r = await request(app).post('/api/auth/login').send({ email: 'sam@test.local', password: 'wrong' });
      expect(r.status).toBe(401);
    }
    const fifth = await request(app).post('/api/auth/login').send({ email: 'sam@test.local', password: 'wrong' });
    expect(fifth.status).toBe(423);
    const right = await request(app).post('/api/auth/login').send({ email: 'sam@test.local', password: PASSWORD });
    expect(right.status).toBe(423);
  });

  test('deactivated users cannot log in', async () => {
    const user = await createUser({ email: 'old@test.local' });
    user.isActive = false;
    await user.save();
    const res = await request(app).post('/api/auth/login').send({ email: 'old@test.local', password: PASSWORD });
    expect(res.status).toBe(401);
  });
});

describe('session', () => {
  test('/me needs a login', async () => {
    expect((await request(app).get('/api/auth/me')).status).toBe(401);
  });

  test('/me returns the logged-in user and logout clears the cookie', async () => {
    const user = await createUser();
    const agent = await loginAgent(app, user);
    const me = await agent.get('/api/auth/me');
    expect(me.status).toBe(200);
    expect(me.body.user.email).toBe(user.email);
    await agent.post('/api/auth/logout');
    expect((await agent.get('/api/auth/me')).status).toBe(401);
  });

  test('a Bearer token also works (for API clients)', async () => {
    const user = await createUser();
    const res = await request(app).post('/api/auth/login').send({ email: user.email, password: PASSWORD });
    const token = /pn_token=([^;]+)/.exec(res.headers['set-cookie'][0])[1];
    expect((await request(app).get('/api/auth/me').set('Authorization', `Bearer ${token}`)).status).toBe(200);
  });

  test('a forged token is rejected', async () => {
    expect((await request(app).get('/api/auth/me').set('Authorization', 'Bearer abc.def.ghi')).status).toBe(401);
  });

  test('change password enforces the password rule', async () => {
    const user = await createUser();
    const agent = await loginAgent(app, user);
    const weak = await agent.post('/api/auth/change-password').send({ currentPassword: PASSWORD, newPassword: 'short' });
    expect(weak.status).toBe(400);
    const ok = await agent.post('/api/auth/change-password').send({ currentPassword: PASSWORD, newPassword: 'BetterPass2027' });
    expect(ok.status).toBe(200);
  });
});

describe('security headers', () => {
  test('helmet headers are set and x-powered-by is hidden', async () => {
    const res = await request(app).get('/api/health');
    expect(res.headers['x-content-type-options']).toBe('nosniff');
    expect(res.headers['x-powered-by']).toBeUndefined();
  });
});
