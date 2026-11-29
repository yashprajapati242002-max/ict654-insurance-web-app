const mongoose = require('mongoose');
const config = require('./config');
const { createApp } = require('./app');
const { startExpiryJob } = require('./services/expiry');

async function start() {
  await mongoose.connect(config.mongoUri);
  const app = createApp();
  startExpiryJob();
  app.listen(config.port, () => {
    // eslint-disable-next-line no-console
    console.log(`PolicyNest API listening on http://localhost:${config.port}`);
  });
}

start().catch((err) => {
  // eslint-disable-next-line no-console
  console.error('Failed to start', err);
  process.exit(1);
});
