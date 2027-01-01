const { describe, it } = require('node:test');
const assert = require('node:assert/strict');

const { redactSensitive } = require('../../utils/logger');
const { CircuitBreaker, CircuitOpenError } = require('../../utils/circuitBreaker');
const { createCache } = require('../../utils/cache');
const { JobQueue } = require('../../utils/jobQueue');
const { hashPassword, verifyPassword } = require('../../utils/password');
const { hasPermission, requirePermission } = require('../../middleware/rbac');
const { computePercentile } = require('../../middleware/metrics');
const { parseOrCreateTrace } = require('../../utils/tracing');

describe('logger.redactSensitive', () => {
  it('redacts sensitive keys recursively without mutating input', () => {
    const input = {
      email: 'user@example.com',
      password: 'super-secret-password',
      nested: {
        authorization: 'Bearer abc.def.ghi',
        otpCode: '123456',
        safeField: 'hello',
      },
      apiKey: 'rk_test_12345',
    };
    const out = redactSensitive(input);
    assert.equal(out.email, 'user@example.com');
    assert.equal(out.password, '[REDACTED]');
    assert.equal(out.nested.authorization, '[REDACTED]');
    assert.equal(out.nested.otpCode, '[REDACTED]');
    assert.equal(out.nested.safeField, 'hello');
    assert.equal(out.apiKey, '[REDACTED]');
    assert.equal(input.password, 'super-secret-password');
  });
});

describe('CircuitBreaker', () => {
  it('opens after threshold failures, invokes fallback, and recovers after timeout', async () => {
    const breaker = new CircuitBreaker({
      name: 'test-svc',
      failureThreshold: 2,
      resetTimeoutMs: 40,
    });

    await assert.rejects(() => breaker.execute(async () => { throw new Error('boom1'); }));
    assert.equal(breaker.getStats().state, 'CLOSED');

    await assert.rejects(() => breaker.execute(async () => { throw new Error('boom2'); }));
    assert.equal(breaker.getStats().state, 'OPEN');

    const fallbackVal = await breaker.execute(
      async () => 'should-not-run',
      () => 'fallback-ok',
    );
    assert.equal(fallbackVal, 'fallback-ok');
    assert.equal(breaker.getStats().totalShortCircuits, 1);

    await assert.rejects(
      () => breaker.execute(async () => 'blocked'),
      (err) => err instanceof CircuitOpenError,
    );

    await new Promise((r) => setTimeout(r, 55));
    const recovered = await breaker.execute(async () => 'live-again');
    assert.equal(recovered, 'live-again');
    assert.equal(breaker.getStats().state, 'CLOSED');
  });
});

describe('cache (LRU memory fallback)', () => {
  it('stores, expires, invalidates by prefix, and bounds maxEntries', async () => {
    const cache = createCache({ maxEntries: 2, defaultTtlSec: 60 });
    await cache.set('public:a', { v: 1 }, 60);
    await cache.set('public:b', { v: 2 }, 60);
    assert.deepEqual(await cache.get('public:a'), { v: 1 });

    // Adding third entry evicts least recently used ('public:b')
    await cache.set('other:c', { v: 3 }, 60);
    assert.equal(await cache.get('public:b'), null);
    assert.deepEqual(await cache.get('public:a'), { v: 1 });
    assert.deepEqual(await cache.get('other:c'), { v: 3 });

    await cache.delByPrefix('public:');
    assert.equal(await cache.get('public:a'), null);
    assert.deepEqual(await cache.get('other:c'), { v: 3 });

    await cache.set('short', { ok: true }, 0.03);
    assert.deepEqual(await cache.get('short'), { ok: true });
    await new Promise((r) => setTimeout(r, 45));
    assert.equal(await cache.get('short'), null);
  });
});

describe('JobQueue', () => {
  it('retries failed jobs and records dead letters after maxRetries', async () => {
    const queue = new JobQueue({ name: 'email', concurrency: 2, maxRetries: 2, baseDelayMs: 5 });
    let transientAttempts = 0;
    queue.enqueue('transient', { id: 1 }, async () => {
      transientAttempts += 1;
      if (transientAttempts < 2) throw new Error('temp error');
    });

    queue.enqueue('permanent', { id: 2 }, async () => {
      throw new Error('always fails');
    });

    await queue.drain();
    const stats = queue.getStats();
    assert.equal(transientAttempts, 2);
    assert.equal(stats.completed, 1);
    assert.equal(stats.deadLetterCount, 1);
  });
});

describe('password (Argon2id + legacy bcrypt migration)', () => {
  it('hashes with Argon2id and verifies accurately', async () => {
    const hash = await hashPassword('StrongPass123!');
    assert.ok(hash.startsWith('$argon2id$'), `Expected argon2id hash, got ${hash.slice(0, 12)}`);

    const ok = await verifyPassword(hash, 'StrongPass123!');
    assert.equal(ok.valid, true);
    assert.equal(ok.needsRehash, false);

    const bad = await verifyPassword(hash, 'WrongPass!');
    assert.equal(bad.valid, false);
  });

  it('verifies legacy bcrypt hash and flags needsRehash=true', async () => {
    const bcrypt = require('bcryptjs');
    const legacy = await bcrypt.hash('LegacyPass123!', 4);
    const res = await verifyPassword(legacy, 'LegacyPass123!');
    assert.equal(res.valid, true);
    assert.equal(res.needsRehash, true);

    const wrong = await verifyPassword(legacy, 'Nope!');
    assert.equal(wrong.valid, false);
  });
});

describe('RBAC permissions', () => {
  it('enforces role-based permissions accurately', () => {
    assert.equal(hasPermission('super_admin', 'security:manage'), true);
    assert.equal(hasPermission('admin', 'projects:write'), true);
    assert.equal(hasPermission('admin', 'messages:delete'), true);
    assert.equal(hasPermission('editor', 'projects:write'), true);
    assert.equal(hasPermission('editor', 'messages:delete'), false);
    assert.equal(hasPermission('editor', 'security:manage'), false);
    assert.equal(hasPermission('viewer', 'dashboard:read'), true);
    assert.equal(hasPermission('viewer', 'projects:write'), false);

    let statusCode = null;
    let body = null;
    const req = { adminUser: { role: 'viewer' } };
    const res = {
      status(code) { statusCode = code; return this; },
      json(payload) { body = payload; return this; },
    };
    let called = false;
    requirePermission('projects:write')(req, res, () => { called = true; });
    assert.equal(called, false);
    assert.equal(statusCode, 403);
    assert.match(body.error, /permission/i);
  });
});

describe('metrics.computePercentile', () => {
  it('computes accurate p50, p95, and p99 values', () => {
    const samples = Array.from({ length: 100 }, (_, i) => i + 1);
    assert.equal(computePercentile(samples, 50), 50);
    assert.equal(computePercentile(samples, 95), 95);
    assert.equal(computePercentile(samples, 99), 99);
    assert.equal(computePercentile([], 95), 0);
  });
});

describe('tracing.parseOrCreateTrace', () => {
  it('preserves incoming valid W3C traceparent and generates one when missing', () => {
    const valid = '00-4bf92f3577b34da6a3ce929d0e0e4736-00f067aa0ba902b7-01';
    const parsed = parseOrCreateTrace(valid);
    assert.equal(parsed.traceId, '4bf92f3577b34da6a3ce929d0e0e4736');
    assert.match(parsed.spanId, /^[0-9a-f]{16}$/);
    assert.match(parsed.traceparent, /^00-4bf92f3577b34da6a3ce929d0e0e4736-[0-9a-f]{16}-01$/);

    const fresh = parseOrCreateTrace('invalid-header');
    assert.match(fresh.traceId, /^[0-9a-f]{32}$/);
    assert.match(fresh.spanId, /^[0-9a-f]{16}$/);
  });
});
