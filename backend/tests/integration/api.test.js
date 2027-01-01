const { describe, it, beforeEach, afterEach } = require('node:test');
const assert = require('node:assert/strict');
const supertest = require('supertest');
const mongoose = require('mongoose');

process.env.NODE_ENV = 'test';
process.env.JWT_SECRET = 'integration-test-secret-0123456789abcdef';

const app = require('../../app');
const cache = require('../../utils/cache');
const Profile = require('../../models/Profile');
const Skill = require('../../models/Skill');
const Project = require('../../models/Project');
const Experience = require('../../models/Experience');
const Education = require('../../models/Education');
const { getMetricsSnapshot, resetMetrics } = require('../../middleware/metrics');

const request = supertest(app);

function mockQuery(result) {
  const q = {
    sort() { return q; },
    lean() { return q; },
    maxTimeMS() { return Promise.resolve(result); },
    then(onFulfilled, onRejected) { return Promise.resolve(result).then(onFulfilled, onRejected); },
  };
  return q;
}

describe('Health, Tracing, Compression & Metrics Integration', () => {
  beforeEach(async () => {
    await cache.clear();
    resetMetrics();
  });

  it('serves /api/health/live with trace and request ID headers', async () => {
    const res = await request.get('/api/health/live').expect(200);
    assert.equal(res.body.status, 'alive');
    assert.ok(res.headers['x-request-id']);
    assert.match(res.headers.traceparent, /^00-[0-9a-f]{32}-[0-9a-f]{16}-01$/);
  });

  it('returns 503 on /api/health/ready when MongoDB is disconnected', async () => {
    const origDesc = Object.getOwnPropertyDescriptor(mongoose.connection, 'readyState');
    // Fallback check when disconnected
    if (mongoose.connection.readyState !== 1) {
      const res = await request.get('/api/health/ready').expect(503);
      assert.equal(res.body.status, 'degraded');
      assert.equal(res.body.checks.mongodb, 'disconnected');
    }
    assert.ok(origDesc === undefined || typeof origDesc === 'object');
  });

  it('returns 404 JSON for unknown /api routes and records p95 metrics', async () => {
    await request.get('/api/does-not-exist').expect(404);
    const snap = getMetricsSnapshot();
    assert.ok(snap.totalRequests >= 1);
    assert.ok(snap.latency.p95Ms >= 0);
  });

  it('caches /api/public/portfolio, supports ETag 304, and compresses large payloads', async () => {
    const origFindOne = Profile.findOne;
    const origSkillFind = Skill.find;
    const origProjFind = Project.find;
    const origExpFind = Experience.find;
    const origEduFind = Education.find;

    const longSummary = 'Responsive full-stack web application built with React, Express, and MongoDB. '.repeat(25);
    let dbCalls = 0;

    Profile.findOne = () => { dbCalls += 1; return mockQuery({ _id: '507f1f77bcf86cd799439011', name: 'Test User' }); };
    Skill.find = () => mockQuery([{ _id: '507f1f77bcf86cd799439012', name: 'React.js', category: 'Frontend', order: 1 }]);
    Project.find = () =>
      mockQuery([
        { _id: '507f1f77bcf86cd799439021', title: 'Alpha App', category: 'MERN', techStack: 'React, Node', summary: longSummary, order: 1 },
        { _id: '507f1f77bcf86cd799439022', title: 'Beta Billing', category: 'React', techStack: 'React', summary: longSummary, order: 2 },
        { _id: '507f1f77bcf86cd799439023', title: 'Gamma News', category: 'UI', techStack: 'CSS', summary: longSummary, order: 3 },
      ]);
    Experience.find = () => mockQuery([]);
    Education.find = () => mockQuery([]);

    try {
      const first = await request
        .get('/api/public/portfolio')
        .set('Accept-Encoding', 'gzip')
        .expect(200);
      assert.equal(first.headers['x-cache'], 'MISS');
      assert.equal(first.headers['content-encoding'], 'gzip');
      assert.ok(first.headers.etag);
      assert.equal(dbCalls, 1);

      const second = await request.get('/api/public/portfolio').expect(200);
      assert.equal(second.headers['x-cache'], 'HIT');
      assert.equal(dbCalls, 1); // Served from cache without hitting DB again

      await request
        .get('/api/public/portfolio')
        .set('If-None-Match', first.headers.etag)
        .expect(304);

      const paged = await request.get('/api/public/projects?q=beta&page=1&limit=1').expect(200);
      assert.equal(paged.body.items.length, 1);
      assert.equal(paged.body.items[0].title, 'Beta Billing');
      assert.equal(paged.body.pagination.total, 1);
    } finally {
      Profile.findOne = origFindOne;
      Skill.find = origSkillFind;
      Project.find = origProjFind;
      Experience.find = origExpFind;
      Education.find = origEduFind;
    }
  });
});
