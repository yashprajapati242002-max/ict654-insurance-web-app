require('dotenv').config({ quiet: true });

const env = process.env.NODE_ENV || 'development';

const config = {
  env,
  port: Number(process.env.PORT) || 4000,
  mongoUri: process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/policynest',
  jwtSecret: process.env.JWT_SECRET || (env === 'production' ? undefined : 'dev-only-secret-change-me'),
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '8h',
  clientOrigin: (process.env.CLIENT_ORIGIN || 'http://localhost:5173').split(',').map((s) => s.trim()),
  cookieSecure: process.env.COOKIE_SECURE === 'true',
  cookieName: 'pn_token',
  // Login lockout (backlog B08)
  maxFailedLogins: 5,
  lockMinutes: 15,
  // Renewal reminders (backlog B09)
  reminderDays: [30, 14, 7],
  uploadLimitBytes: 10 * 1024 * 1024,
  // Demo site: create the demo logins and reference data on start-up (fake data only)
  demoAccounts: process.env.DEMO_ACCOUNTS === 'true',
};

if (!config.jwtSecret) {
  throw new Error('JWT_SECRET must be set in production');
}

module.exports = config;
