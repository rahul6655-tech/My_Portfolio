const path = require('node:path');
const express = require('express');
const cookieParser = require('cookie-parser');
const logger = require('morgan');
const cors = require('cors');
const helmet = require('helmet');

const indexRouter = require('./routes/index');
const publicRouter = require('./routes/public');
const authRouter = require('./routes/auth');
const adminRouter = require('./routes/admin');

const app = express();

// Strip trailing slashes and support comma-separated origins (prevents CORS mismatch from "https://site.com/")
const rawOrigins = process.env.CLIENT_ORIGIN || 'http://localhost:3000';
const allowedOrigins = rawOrigins
  .split(',')
  .map((o) => o.trim().replace(/\/+$/, ''))
  .filter(Boolean);
const corsOrigin = allowedOrigins.length === 1 ? allowedOrigins[0] : allowedOrigins;
const isProd = process.env.NODE_ENV === 'production';

// Recursively strips MongoDB operator keys ($ne, $gt, dotted paths, __proto__) from user input
function sanitizeInput(value) {
  if (Array.isArray(value)) {
    return value.map(sanitizeInput);
  }
  if (value && typeof value === 'object') {
    const clean = {};
    for (const [key, val] of Object.entries(value)) {
      if (key.startsWith('$') || key.includes('.') || key === '__proto__' || key === 'constructor' || key === 'prototype') {
        continue;
      }
      clean[key] = sanitizeInput(val);
    }
    return clean;
  }
  return value;
}

app.disable('x-powered-by');
app.use(helmet({ crossOriginResourcePolicy: { policy: 'cross-origin' } }));
app.use(cors({ origin: corsOrigin, credentials: true }));
app.use(logger(isProd ? 'combined' : 'dev'));
app.use(express.json({ limit: '1mb' }));
app.use(express.urlencoded({ extended: false, limit: '1mb' }));
app.use((req, _res, next) => {
  if (req.body && typeof req.body === 'object') req.body = sanitizeInput(req.body);
  if (req.query && typeof req.query === 'object') req.query = sanitizeInput(req.query);
  if (req.params && typeof req.params === 'object') req.params = sanitizeInput(req.params);
  next();
});
app.use(cookieParser());
app.use(express.static(path.join(__dirname, 'public')));
app.use(
  '/uploads',
  express.static(path.join(__dirname, 'uploads'), {
    maxAge: '7d',
    dotfiles: 'ignore',
    setHeaders: (res, filePath) => {
      res.setHeader('X-Content-Type-Options', 'nosniff');
      const ext = path.extname(filePath).toLowerCase();
      // Force non-image uploaded files to download instead of rendering inline
      if (!['.png', '.jpg', '.jpeg', '.webp', '.gif'].includes(ext)) {
        res.setHeader('Content-Disposition', 'attachment');
      }
    },
  }),
);

app.use('/', indexRouter);
app.use('/api/public', publicRouter);
app.use('/api/auth', authRouter);
app.use('/api/admin', adminRouter);

app.use('/api/*', (_req, res) => {
  res.status(404).json({ error: 'API endpoint not found.' });
});

// Centralized error handler
app.use((err, req, res, _next) => {
  if (err && err.code === 'LIMIT_FILE_SIZE') {
    const isResume = String(req.originalUrl || '').includes('resume');
    return res.status(400).json({
      error: isResume ? 'Resume file must be 10 MB or smaller.' : 'Image must be 5 MB or smaller.',
    });
  }
  if (err && err.name === 'CastError') {
    return res.status(400).json({ error: 'Invalid record ID.' });
  }
  if (err && err.name === 'ValidationError') {
    return res.status(400).json({ error: err.message });
  }

  console.error('[express error]', err);
  const status = err && Number.isInteger(err.status) ? err.status : 500;
  return res.status(status).json({
    error: isProd && status >= 500 ? 'Internal server error.' : err?.message || 'Unexpected server error.',
  });
});

module.exports = app;
