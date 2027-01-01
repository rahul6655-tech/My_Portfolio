const path = require('node:path');
const express = require('express');
const cookieParser = require('cookie-parser');
const compression = require('compression');
const cors = require('cors');
const helmet = require('helmet');
const rateLimit = require('express-rate-limit');

const indexRouter = require('./routes/index');
const publicRouter = require('./routes/public');
const authRouter = require('./routes/auth');
const adminRouter = require('./routes/admin');
const { tracingMiddleware } = require('./utils/tracing');
const { metricsMiddleware } = require('./middleware/metrics');
const logger = require('./utils/logger');

const app = express();

// Trust reverse proxy (Vercel/Render/Cloudflare/Nginx) so rate limits see real client IPs
const trustProxyRaw = process.env.TRUST_PROXY;
if (trustProxyRaw !== undefined && trustProxyRaw !== '') {
  app.set('trust proxy', trustProxyRaw === 'true' ? 1 : Number(trustProxyRaw) || 1);
} else if (process.env.NODE_ENV === 'production') {
  app.set('trust proxy', 1);
}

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

const globalApiLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: Number(process.env.GLOBAL_RATE_LIMIT_MAX) || 200,
  standardHeaders: true,
  legacyHeaders: false,
  skip: (req) => req.path === '/health' || req.path === '/health/live' || req.path === '/health/ready',
  message: { error: 'Too many requests from this IP. Please slow down and try again shortly.' },
});

const REQUEST_TIMEOUT_MS = Number(process.env.REQUEST_TIMEOUT_MS) || 15000;

app.disable('x-powered-by');
app.use(tracingMiddleware);
app.use(metricsMiddleware);
app.use(
  helmet({
    crossOriginResourcePolicy: { policy: 'cross-origin' },
    contentSecurityPolicy: {
      useDefaults: true,
      directives: {
        defaultSrc: ["'self'"],
        imgSrc: ["'self'", 'data:', 'https:', 'blob:'],
        scriptSrc: ["'self'"],
        frameAncestors: ["'none'"],
      },
    },
    hsts: isProd ? { maxAge: 63072000, includeSubDomains: true, preload: true } : false,
    referrerPolicy: { policy: 'strict-origin-when-cross-origin' },
  }),
);
app.use((_req, res, next) => {
  res.setHeader('Permissions-Policy', 'camera=(), microphone=(), geolocation=()');
  next();
});
app.use(compression({ threshold: 1024 }));
app.use(cors({ origin: corsOrigin, credentials: true }));
app.use(express.json({ limit: '1mb' }));
app.use(express.urlencoded({ extended: false, limit: '1mb' }));
app.use((req, _res, next) => {
  if (req.body && typeof req.body === 'object') req.body = sanitizeInput(req.body);
  if (req.query && typeof req.query === 'object') req.query = sanitizeInput(req.query);
  if (req.params && typeof req.params === 'object') req.params = sanitizeInput(req.params);
  next();
});
app.use(cookieParser());

// Structured JSON request logging (never logs secrets/auth headers)
app.use((req, res, next) => {
  const start = Date.now();
  res.on('finish', () => {
    logger.info('http_request', {
      requestId: req.requestId,
      traceId: req.trace?.traceId,
      method: req.method,
      path: req.originalUrl?.split('?')[0],
      status: res.statusCode,
      durationMs: Date.now() - start,
    });
  });
  next();
});

// Request timeout guard so slow handlers never hang indefinitely
app.use((req, res, next) => {
  const timer = setTimeout(() => {
    if (!res.headersSent) {
      logger.warn('http_request_timeout', {
        requestId: req.requestId,
        method: req.method,
        path: req.originalUrl?.split('?')[0],
      });
      res.status(504).json({ error: 'Request timed out. Please try again.' });
    }
  }, REQUEST_TIMEOUT_MS);
  timer.unref?.();
  res.on('finish', () => clearTimeout(timer));
  res.on('close', () => clearTimeout(timer));
  next();
});

app.use(express.static(path.join(__dirname, 'public'), { maxAge: '7d' }));
app.use(
  '/uploads',
  express.static(path.join(__dirname, 'uploads'), {
    maxAge: '7d',
    dotfiles: 'ignore',
    setHeaders: (res, filePath) => {
      res.setHeader('X-Content-Type-Options', 'nosniff');
      const ext = path.extname(filePath).toLowerCase();
      if (!['.png', '.jpg', '.jpeg', '.webp', '.gif'].includes(ext)) {
        res.setHeader('Content-Disposition', 'attachment');
      }
    },
  }),
);

app.use('/', indexRouter);
app.use('/api', globalApiLimiter);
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
  if (err && err.type === 'entity.too.large') {
    return res.status(413).json({ error: 'Request payload is too large.' });
  }
  if (err && err.name === 'CastError') {
    return res.status(400).json({ error: 'Invalid record ID.' });
  }
  if (err && err.name === 'ValidationError') {
    return res.status(400).json({ error: err.message });
  }

  logger.error('express_error', {
    requestId: req.requestId,
    traceId: req.trace?.traceId,
    method: req.method,
    path: req.originalUrl?.split('?')[0],
    err,
  });
  const status = err && Number.isInteger(err.status) ? err.status : 500;
  return res.status(status).json({
    error: isProd && status >= 500 ? 'Internal server error.' : err?.message || 'Unexpected server error.',
  });
});

module.exports = app;
