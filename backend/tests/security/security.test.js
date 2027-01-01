const { describe, it, afterEach } = require('node:test');
const assert = require('node:assert/strict');
const jwt = require('jsonwebtoken');
const supertest = require('supertest');

process.env.NODE_ENV = 'test';
process.env.JWT_SECRET = 'security-test-secret-0123456789abcdef';

const app = require('../../app');
const AdminSession = require('../../models/AdminSession');
const Admin = require('../../models/Admin');
const Profile = require('../../models/Profile');
const Skill = require('../../models/Skill');
const Project = require('../../models/Project');
const Experience = require('../../models/Experience');
const Education = require('../../models/Education');
const Message = require('../../models/Message');
const { projectSchema } = require('../../middleware/validate');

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

describe('Defensive Security Test Suite', () => {
  it('sets hardened security headers and hides X-Powered-By', async () => {
    const res = await request.get('/api/health/live').expect(200);
    assert.equal(res.headers['x-powered-by'], undefined);
    assert.equal(res.headers['x-content-type-options'], 'nosniff');
    assert.equal(res.headers['x-frame-options'], 'SAMEORIGIN');
    assert.equal(res.headers['referrer-policy'], 'strict-origin-when-cross-origin');
    assert.ok(res.headers['content-security-policy']);
    assert.ok(res.headers['permissions-policy']);
  });

  it('blocks unauthenticated and tampered JWT access to admin & metrics routes', async () => {
    await request.get('/api/admin/overview').expect(401);
    await request.get('/api/admin/metrics').expect(401);

    await request
      .get('/api/admin/overview')
      .set('Authorization', 'Bearer invalid.jwt.token')
      .expect(401);

    // Pending 2FA token MUST NOT grant access to admin endpoints
    const pendingToken = jwt.sign(
      { sub: 'admin@example.com', scope: '2fa_pending' },
      process.env.JWT_SECRET,
      { expiresIn: '5m' },
    );
    await request
      .get('/api/admin/overview')
      .set('Authorization', `Bearer ${pendingToken}`)
      .expect(403);
  });

  it('enforces RBAC: viewer can read overview but cannot write/delete/read metrics', async () => {
    const origFindSession = AdminSession.findOne;
    const origCountSessions = AdminSession.countDocuments;
    const origAdminFindOne = Admin.findOne;
    const origProfileFindOne = Profile.findOne;
    const origSkillFind = Skill.find;
    const origProjectFind = Project.find;
    const origExpFind = Experience.find;
    const origEduFind = Education.find;
    const origMsgFind = Message.find;

    AdminSession.findOne = async () => ({
      _id: '507f1f77bcf86cd799439099',
      sessionPrefix: 'viewer12',
      lastActivityAt: new Date(),
      expiresAt: new Date(Date.now() + 60 * 60 * 1000),
      save: async () => {},
    });
    AdminSession.countDocuments = async () => 1;
    Admin.findOne = () => mockQuery({ email: 'viewer@example.com', twoFactorEnabled: true });
    Profile.findOne = () => mockQuery({ name: 'Portfolio' });
    Skill.find = () => mockQuery([]);
    Project.find = () => mockQuery([]);
    Experience.find = () => mockQuery([]);
    Education.find = () => mockQuery([]);
    Message.find = () => mockQuery([]);

    const viewerToken = jwt.sign(
      {
        sub: 'viewer@example.com',
        aid: '507f1f77bcf86cd799439001',
        sid: 'viewer-session-token-123456',
        role: 'viewer',
        scope: 'admin_full',
        twoFactorVerified: true,
      },
      process.env.JWT_SECRET,
      { expiresIn: '1h' },
    );

    try {
      await request
        .get('/api/admin/overview')
        .set('Authorization', `Bearer ${viewerToken}`)
        .expect(200);

      await request
        .post('/api/admin/projects')
        .set('Authorization', `Bearer ${viewerToken}`)
        .send({ title: 'Blocked' })
        .expect(403);

      await request
        .delete('/api/admin/messages/507f1f77bcf86cd799439011')
        .set('Authorization', `Bearer ${viewerToken}`)
        .expect(403);

      await request
        .get('/api/admin/metrics')
        .set('Authorization', `Bearer ${viewerToken}`)
        .expect(403);
    } finally {
      AdminSession.findOne = origFindSession;
      AdminSession.countDocuments = origCountSessions;
      Admin.findOne = origAdminFindOne;
      Profile.findOne = origProfileFindOne;
      Skill.find = origSkillFind;
      Project.find = origProjectFind;
      Experience.find = origExpFind;
      Education.find = origEduFind;
      Message.find = origMsgFind;
    }
  });

  it('rejects malformed MongoDB ObjectIds cleanly with 400', async () => {
    const res = await request.get('/api/public/projects/not-a-valid-objectid').expect(400);
    assert.match(res.body.error, /invalid id/i);
  });

  it('blocks XSS javascript: URLs in project validation schema', async () => {
    await assert.rejects(() =>
      projectSchema.validate({
        title: 'XSS Test',
        year: '2026',
        category: 'Web',
        summary: 'Attempting unsafe URL scheme in liveUrl.',
        thumbnailUrl: '/images/test.jpg',
        liveUrl: 'javascript:alert(1)',
      }),
    );
  });

  it('rejects oversized JSON payloads with 413', async () => {
    const huge = 'a'.repeat(1_200_000);
    await request
      .post('/api/public/contact')
      .send({ name: 'Big', email: 'a@b.com', subject: 'Big', message: huge })
      .expect(413);
  });

  it('strips NoSQL operator keys & rejects invalid Idempotency-Key and honeypot spam', async () => {
    await request
      .post('/api/public/contact')
      .set('Idempotency-Key', 'bad key!!')
      .send({ name: 'Test', email: 'a@b.com', subject: 'Hello', message: 'Valid message body here.' })
      .expect(400);

    // Honeypot catches bots silently with 200 and emailQueued: false
    const spamRes = await request
      .post('/api/public/contact')
      .send({
        name: 'Bot',
        email: 'bot@example.com',
        subject: 'Buy now',
        message: 'This is automated spam content.',
        companyWebsite: 'https://spam.example.com',
        $ne: 'injected',
      })
      .expect(200);
    assert.equal(spamRes.body.emailQueued, false);

    // NoSQL operator object sent to login fails validation cleanly instead of querying with $ne
    await request
      .post('/api/auth/login')
      .send({ email: { $ne: '' }, password: { $gt: '' } })
      .expect(400);
  });

  it('enforces contact route rate limiting (429 after max requests)', async () => {
    let hit429 = false;
    for (let i = 0; i < 8; i += 1) {
      const res = await request
        .post('/api/public/contact')
        .send({ name: 'Rate', email: 'bad-email', subject: 'Hi', message: 'short' });
      if (res.status === 429) {
        hit429 = true;
        break;
      }
    }
    assert.equal(hit429, true, 'Expected contactLimiter to trigger HTTP 429');
  });
});
