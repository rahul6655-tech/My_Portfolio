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

const clientOrigin = process.env.CLIENT_ORIGIN || 'http://localhost:3000';
const isProd = process.env.NODE_ENV === 'production';

app.disable('x-powered-by');
app.use(helmet({ crossOriginResourcePolicy: { policy: 'cross-origin' } }));
app.use(cors({ origin: clientOrigin, credentials: true }));
app.use(logger(isProd ? 'combined' : 'dev'));
app.use(express.json({ limit: '1mb' }));
app.use(express.urlencoded({ extended: false }));
app.use(cookieParser());
app.use(express.static(path.join(__dirname, 'public')));
app.use('/uploads', express.static(path.join(__dirname, 'uploads'), { maxAge: '7d' }));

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
