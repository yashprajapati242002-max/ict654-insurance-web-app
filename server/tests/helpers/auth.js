const request = require('supertest');
const User = require('../../src/models/User');

const PASSWORD = 'Testing!2026';

async function createUser({ role = 'renewal_employee', email, name, registerAliases } = {}) {
  const user = new User({ name: name || `${role} user`, email: email || `${role}-${Math.random().toString(36).slice(2, 7)}@test.local`, role, registerAliases });
  await user.setPassword(PASSWORD);
  await user.save();
  return user;
}

/** Log in and return a supertest agent that keeps the auth cookie. */
async function loginAgent(app, user) {
  const agent = request.agent(app);
  const res = await agent.post('/api/auth/login').send({ email: user.email, password: PASSWORD });
  if (res.status !== 200) throw new Error(`login failed: ${res.status} ${JSON.stringify(res.body)}`);
  return agent;
}

module.exports = { PASSWORD, createUser, loginAgent };
