const config = require('../config');

function notFound(req, res) {
  res.status(404).json({ success: false, message: 'Not found', error: 'Not found' });
}

// eslint-disable-next-line no-unused-vars
function errorHandler(err, req, res, next) {
  let status = err.status || err.statusCode || 500;
  let message = err.message || 'Something went wrong';
  if (err.name === 'ValidationError') {
    status = 400;
    message = Object.values(err.errors).map((e) => e.message).join('; ');
  } else if (err.name === 'CastError') {
    status = 400;
    message = `Invalid ${err.path}`;
  } else if (err.code === 11000) {
    status = 409;
    message = `Already exists: ${Object.keys(err.keyValue || {}).join(', ')}`;
  } else if (err.code === 'LIMIT_FILE_SIZE') {
    status = 413;
    message = 'File is too large (10 MB limit)';
  }
  if (status >= 500 && config.env !== 'test') {
    // eslint-disable-next-line no-console
    console.error(err);
  }
  const shown = status >= 500 && config.env === 'production' ? 'Something went wrong' : message;
  res.status(status).json({ success: false, message: shown, error: shown, details: err.details });
}

module.exports = { notFound, errorHandler };
