const multer = require('multer');
const config = require('../config/env');

function notFoundHandler(req, res) {
  res.status(404).json({ message: `Endpoint not found: ${req.method} ${req.originalUrl}` });
}

function errorHandler(err, req, res, _next) {
  if (err instanceof multer.MulterError) {
    if (err.code === 'LIMIT_FILE_SIZE') {
      return res.status(400).json({
        message: `File size exceeds the maximum allowed limit of ${Math.round(config.maxFileSizeBytes / (1024 * 1024))} MB.`,
      });
    }
    return res.status(400).json({ message: `File upload error: ${err.message}` });
  }

  if (err.message && err.message.includes('Invalid file type')) {
    return res.status(400).json({ message: err.message });
  }

  if (err.code === 11000) {
    const dupField = Object.keys(err.keyPattern || {})[0] || 'record';
    return res.status(409).json({
      message: `A record with this ${dupField} already exists.`,
    });
  }

  if (err.name === 'ValidationError') {
    const details = Object.values(err.errors || {}).map((e) => e.message);
    return res.status(400).json({ message: details[0] || 'Validation error.' });
  }

  const statusCode = err.statusCode || 500;
  if (statusCode >= 500) {
    console.error('[SCVP ERROR]', err);
  }

  res.status(statusCode).json({
    message: statusCode >= 500 ? 'An unexpected server error occurred.' : err.message,
  });
}

module.exports = {
  notFoundHandler,
  errorHandler,
};
