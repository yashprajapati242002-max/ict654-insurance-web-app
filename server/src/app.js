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
  app.use(cookieParser());
  if (config.env === 'development') app.use(morgan('dev'));
  app.use('/api', rateLimit({ windowMs: 60 * 1000, limit: config.env === 'test' ? 10000 : 300, standardHeaders: 'draft-7', legacyHeaders: false }));

  app.get('/api/health', (req, res) => res.json({ ok: true, service: 'policynest-api' }));
  app.use('/api/auth', require('./routes/auth'));

  // Everything below needs a login
  const api = express.Router();
  api.use(requireAuth);
  api.use('/users', require('./routes/users'));
  api.use('/families', require('./routes/families'));
  api.use('/customers', require('./routes/customers'));
  const { insurers, products } = require('./routes/insurers');
  api.use('/insurers', insurers);
  api.use('/products', products);
  api.use('/policies', require('./routes/policies'));
  api.use('/renewals', require('./routes/renewals'));
  api.use('/imports', require('./routes/imports'));
  api.use('/leads', require('./routes/leads'));
  api.use('/consents', require('./routes/consents'));
  api.use('/dashboard', require('./routes/dashboard'));
  api.use('/audit', require('./routes/audit'));
  app.use('/api', api);

  app.use(notFound);
  app.use(errorHandler);
  return app;
}

module.exports = { createApp };
