/**
 * Daily housekeeping: active policies whose end date has passed become
 * "expired" so they move to the expired / win-back lists. Runs at start-up and
 * then every few hours. Nothing is sent to customers.
 */
const Policy = require('../models/Policy');
const { today } = require('../utils/dates');

async function expirePastDue(now = today()) {
  const result = await Policy.updateMany({ status: 'active', endDate: { $lt: now } }, { $set: { status: 'expired' } });
  return result.modifiedCount;
}

function startExpiryJob(intervalMs = 6 * 60 * 60 * 1000) {
  const run = () => expirePastDue().catch((err) => console.error('[expiry]', err.message));
  run();
  const timer = setInterval(run, intervalMs);
  timer.unref();
  return timer;
}

module.exports = { expirePastDue, startExpiryJob };
