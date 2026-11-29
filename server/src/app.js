const fs = require('fs');
const path = require('path');
const express = require('express');
const helmet = require('helmet');
const cors = require('cors');
const cookieParser = require('cookie-parser');
const morgan = require('morgan');
const rateLimit = require('express-rate-limit');
const config = require('./config');
const { requireAuth } = require('./middleware/auth');
const { notFound, errorHandler } = require('./middleware/errors');

function createApp() {
  const app = express();
  app.set('trust proxy', 1);
  app.disable('x-powered-by');
  app.use(helmet());
  app.use(cors({ origin: config.clientOrigin, credentials: true }));
  app.use(express.json({ limit: '1mb' }));
  app.use(express.urlencoded({ extended: false, limit: '1mb' }));
  app.use(cookieParser());
  if (config.env === 'development') app.use(morgan('dev'));
  app.use('/api', rateLimit({ windowMs: 60 * 1000, limit: config.env === 'test' ? 10000 : 300, standardHeaders: 'draft-7', legacyHeaders: false }));

  app.get('/api/health', (req, res) => res.json({ ok: true, success: true, service: 'policynest-api' }));
  app.use('/api/auth', require('./routes/auth'));
  // Public website contact form (POST is open, reading needs a login)
  app.use('/api/contact', require('./routes/contact'));

  // Everything below needs a login
  const api = express.Router();
  api.use(requireAuth);
  api.use('/staff', require('./routes/staff'));
  api.use('/customers', require('./routes/customers'));
  api.use('/policies/:policyId/quotations', require('./routes/quotations'));
  api.use('/policies', require('./routes/policies'));
  api.use('/claims', require('./routes/claims'));
  api.use('/collections', require('./routes/collections'));
  api.use('/commissions', require('./routes/commissions'));
  api.use('/contests', require('./routes/contests'));
  api.use('/groups', require('./routes/groups'));
  api.use('/reminders', require('./routes/reminders'));
  api.use('/escalations', require('./routes/escalations'));
  api.use('/daily-logs', require('./routes/dailyLogs'));
  api.use('/files', require('./routes/files'));
  const { insurers, products } = require('./routes/insurers');
  api.use('/insurers', insurers);
  api.use('/products', products);
  api.use('/imports', require('./routes/imports'));
  api.use('/leads', require('./routes/leads'));
  api.use('/consents', require('./routes/consents'));
  api.use('/dashboard', require('./routes/dashboard'));
  api.use('/audit', require('./routes/audit'));
  app.use('/api', api);

  // One-service deployment: serve the built staff portal from client/dist
  const dist = path.join(__dirname, '..', '..', 'client', 'dist');
  if (config.env !== 'test' && fs.existsSync(path.join(dist, 'index.html'))) {
    app.use(express.static(dist, { index: false, maxAge: '1h' }));
    app.get(/^\/(?!api(\/|$)).*/, (req, res) => res.sendFile(path.join(dist, 'index.html')));
  }

  app.use(notFound);
  app.use(errorHandler);
  return app;
}

module.exports = { createApp };
