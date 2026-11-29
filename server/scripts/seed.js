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
const { ensureDemoAccounts } = require('../src/services/demoAccounts');

function argValue(flag) {
  const i = process.argv.indexOf(flag);
  if (i === -1) return undefined;
  const next = process.argv[i + 1];
  return next && !next.startsWith('--') ? next : true;
}

async function main() {
  if (config.env === 'production') throw new Error('Refusing to seed a production database');
  await mongoose.connect(config.mongoUri);
  if (argValue('--reset')) {
    await mongoose.connection.dropDatabase();
    console.log('Database reset');
  }
  console.log('Users');
  await ensureDemoAccounts(console.log);
  console.log('Reference data', await seedReferenceData());

  const excel = argValue('--excel');
  if (excel) {
    const path = excel === true ? process.env.FAKE_DATA_XLSX : excel;
    // Loaded lazily so the seed works before the importer exists
    const { importWorkbookFromFile } = require('../src/services/importer');
    const admin = await User.findOne({ role: 'owner' });
    console.log(`Importing ${path}`);
    const result = await importWorkbookFromFile(path, { user: admin });
    const { policies, families, customers, created } = result.summary;
    console.log(`Imported ${policies} policies for ${customers} customers in ${families} groups`, created);
    if (result.issues.length) console.log(`${result.issues.length} data-quality notes, see Import history in the app`);
    const { generateLeads } = require('../src/services/leadEngine');
    console.log('Leads', await generateLeads());
  }
  await mongoose.disconnect();
}

main().catch(async (err) => {
  console.error(err);
  await mongoose.disconnect();
  process.exit(1);
});
