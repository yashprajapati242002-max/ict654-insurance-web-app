/**
 * Run the API without installing MongoDB: starts a local MongoDB with
 * mongodb-memory-server (downloads the database binary once), keeps its data in
 * server/.devdb so it survives restarts, seeds demo logins and reference data,
 * optionally imports the FAKE workbook, then starts the API on PORT (4000).
 *
 *   npm run dev:nodb
 *   npm run dev:nodb -- --excel "C:\path\to\ALL_DEPT_FAKE_AU.xlsx"
 *   npm run dev:nodb -- --reset       # wipe the local data and start again
 */
const fs = require('fs');
const path = require('path');
const { MongoMemoryServer } = require('mongodb-memory-server');

async function main() {
  const dbPath = path.join(__dirname, '..', '.devdb');
  fs.mkdirSync(dbPath, { recursive: true });
  const firstRun = fs.readdirSync(dbPath).length === 0;
  const mongo = await MongoMemoryServer.create({ instance: { dbPath, port: 27017, storageEngine: 'wiredTiger' } });
  process.env.MONGODB_URI = mongo.getUri('policynest');
  console.log(`Local MongoDB running at ${process.env.MONGODB_URI} (data in ${dbPath})`);

  const excelIdx = process.argv.indexOf('--excel');
  const excel = excelIdx > -1 ? process.argv[excelIdx + 1] : undefined;
  const reset = process.argv.includes('--reset');
  if (firstRun || excel || reset) {
    const { spawn } = require('child_process');
    const args = [path.join(__dirname, 'seed.js')];
    if (reset) args.push('--reset');
    if (excel) args.push('--excel', excel);
    // Run the seed without blocking this process: this process owns MongoDB and
    // must keep reading its output, or MongoDB stalls and the seed hangs.
    const code = await new Promise((resolve, reject) => {
      const child = spawn(process.execPath, args, { stdio: 'inherit', env: process.env });
      child.on('error', reject);
      child.on('exit', resolve);
    });
    if (code !== 0) throw new Error(`Seed failed (exit code ${code})`);
  }

  require('../src/server');
  const stop = async () => {
    await mongo.stop({ doCleanup: false });
    process.exit(0);
  };
  process.on('SIGINT', stop);
  process.on('SIGTERM', stop);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
