/**
 * Demo logins for development and the student demo site (fake data only).
 * registerAliases are the (fake) names in the register's GIVEN TO column, so
 * imported renewals land with the right person.
 */
const User = require('../models/User');

const TEAM = [
  { name: 'Yash Natvarbhai Prajapati', email: 'yash@policynest.test', role: 'manager', registerAliases: ['MITCHELL', 'NABIL', 'NABILL', 'HUDSON'] },
  { name: 'Mohammed Ashraf Ali', email: 'mohammed@policynest.test', role: 'renewal_employee', registerAliases: ['COOPER', 'COOPRE', 'DINA', 'TOM'] },
  { name: 'Abdul Sami Md', email: 'abdulsami@policynest.test', role: 'renewal_employee', registerAliases: ['JULIE', 'JIN', 'HYUN', 'YONG'] },
];

async function upsertUser({ name, email, role, password, registerAliases = [] }, log = () => {}) {
  let user = await User.findOne({ email });
  if (!user) {
    user = new User({ name, email, role, registerAliases });
    await user.setPassword(password);
    await user.save();
    log(`  created ${role} ${email}`);
  }
  return user;
}

/** Create the owner and team logins if they do not exist yet (existing accounts are left alone). */
async function ensureDemoAccounts(log = () => {}) {
  await upsertUser({ name: 'PolicyNest', email: process.env.SEED_ADMIN_EMAIL || 'admin@policynest.test', role: 'owner', password: process.env.SEED_ADMIN_PASSWORD || 'ChangeMe!2026' }, log);
  for (const member of TEAM) await upsertUser({ ...member, password: process.env.SEED_STAFF_PASSWORD || 'Staff!2026' }, log);
}

module.exports = { TEAM, ensureDemoAccounts };
