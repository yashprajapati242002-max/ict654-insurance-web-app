/**
 * Development seed. Creates demo logins and the insurer/product reference data.
 *
 *   npm run seed                       # users + reference data
 *   npm run seed -- --excel <path>     # ...and import the FAKE dataset from a local path
 *   npm run seed -- --reset            # wipe the database first (development only)
 *
 * The spreadsheet is read from your computer at run time and is never copied
 * into the repository.
 */
const mongoose = require('mongoose');
const config = require('../src/config');
const User = require('../src/models/User');
const { seedReferenceData } = require('../src/services/reference');

const DEMO_STAFF = [
  { name: 'Mitchell Reid', email: 'mitchell@policynest.test', registerAliases: ['MITCHELL'] },
  { name: 'Cooper Nguyen', email: 'cooper@policynest.test', registerAliases: ['COOPER'] },
  { name: 'Julie Tran', email: 'julie@policynest.test', registerAliases: ['JULIE'] },
  { name: 'Jin Park', email: 'jin@policynest.test', registerAliases: ['JIN'] },
];

function argValue(flag) {
  const i = process.argv.indexOf(flag);
  if (i === -1) return undefined;
  const next = process.argv[i + 1];
  return next && !next.startsWith('--') ? next : true;
}

async function upsertUser({ name, email, role, password, registerAliases = [] }) {
  let user = await User.findOne({ email });
  if (!user) {
    user = new User({ name, email, role, registerAliases });
    await user.setPassword(password);
    await user.save();
    console.log(`  created ${role} ${email}`);
  }
  return user;
}

async function main() {
  if (config.env === 'production') throw new Error('Refusing to seed a production database');
  await mongoose.connect(config.mongoUri);
  if (argValue('--reset')) {
    await mongoose.connection.dropDatabase();
    console.log('Database reset');
  }
  console.log('Users');
  await upsertUser({ name: 'PolicyNest Admin', email: process.env.SEED_ADMIN_EMAIL || 'admin@policynest.test', role: 'admin', password: process.env.SEED_ADMIN_PASSWORD || 'ChangeMe!2026' });
  for (const s of DEMO_STAFF) await upsertUser({ ...s, role: 'staff', password: process.env.SEED_STAFF_PASSWORD || 'Staff!2026' });
  console.log('Reference data', await seedReferenceData());

  const excel = argValue('--excel');
  if (excel) {
    const path = excel === true ? process.env.FAKE_DATA_XLSX : excel;
    // Loaded lazily so the seed works before the importer exists
    const { importWorkbookFromFile } = require('../src/services/importer');
    const admin = await User.findOne({ role: 'admin' });
    console.log(`Importing ${path}`);
    const result = await importWorkbookFromFile(path, { user: admin });
    console.log('Import summary', result.summary);
    if (result.errors.length) console.log(`${result.errors.length} rows flagged, see Import history in the app`);
  }
  await mongoose.disconnect();
}

main().catch(async (err) => {
  console.error(err);
  await mongoose.disconnect();
  process.exit(1);
});
