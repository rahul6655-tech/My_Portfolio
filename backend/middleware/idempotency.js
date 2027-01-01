const crypto = require('node:crypto');
const mongoose = require('mongoose');
const IdempotencyKey = require('../models/IdempotencyKey');

const IDEMPOTENCY_TTL_MS = 24 * 60 * 60 * 1000; // 24h
const KEY_FORMAT_RE = /^[a-zA-Z0-9._:-]{8,128}$/;

function createIdempotencyMiddleware(scope = 'default') {
  return async (req, res, next) => {
    const rawKey = String(req.headers['idempotency-key'] || '').trim();
    if (!rawKey) return next();

    if (!KEY_FORMAT_RE.test(rawKey)) {
      return res.status(400).json({
        error: 'Invalid Idempotency-Key header (8–128 alphanumeric, dot, dash, underscore, or colon characters).',
      });
    }

    const keyHash = crypto
      .createHash('sha256')
      .update(`${scope}:${req.method}:${rawKey}`)
      .digest('hex');

    if (mongoose.connection.readyState !== 1) return next();

    try {
      const existing = await IdempotencyKey.findOne({ keyHash }).lean();
      if (existing) {
        res.setHeader('X-Idempotency-Replayed', 'true');
        return res.status(existing.statusCode).json(existing.responseBody);
      }

      const originalJson = res.json.bind(res);
      res.json = (body) => {
        if (res.statusCode >= 200 && res.statusCode < 300) {
          IdempotencyKey.create({
            keyHash,
            scope,
            statusCode: res.statusCode,
            responseBody: body,
            expiresAt: new Date(Date.now() + IDEMPOTENCY_TTL_MS),
          }).catch(() => {});
        }
        return originalJson(body);
      };
      return next();
    } catch {
      return next();
    }
  };
}

module.exports = { createIdempotencyMiddleware };
