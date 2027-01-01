const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const express = require('express');
const rateLimit = require('express-rate-limit');
const Profile = require('../models/Profile');
const Admin = require('../models/Admin');
const Skill = require('../models/Skill');
const Project = require('../models/Project');
const Experience = require('../models/Experience');
const Education = require('../models/Education');
const Message = require('../models/Message');
const { contactSchema, validateBody, validateObjectId } = require('../middleware/validate');
const { createIdempotencyMiddleware } = require('../middleware/idempotency');
const { UPLOADS_DIR } = require('../middleware/upload');
const { sendContactNotificationEmail } = require('../utils/mailer');
const cache = require('../utils/cache');
const jobQueue = require('../utils/jobQueue');
const logger = require('../utils/logger');

const router = express.Router();

const PUBLIC_CACHE_TTL_SEC = Number(process.env.CACHE_TTL_SECONDS) || 60;
const DB_QUERY_TIMEOUT_MS = 5000;

const contactLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: Number(process.env.CONTACT_RATE_LIMIT_MAX) || 5,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Too many messages sent recently. Please wait 15 minutes and try again.' },
});

function setPublicCacheHeaders(req, res, payload, maxAgeSec = 30) {
  const etag = `"${crypto.createHash('sha1').update(JSON.stringify(payload)).digest('hex').slice(0, 16)}"`;
  res.setHeader('ETag', etag);
  res.setHeader('Cache-Control', `public, max-age=${maxAgeSec}, stale-while-revalidate=${maxAgeSec * 2}`);
  if (req.headers['if-none-match'] === etag) {
    res.status(304).end();
    return true;
  }
  return false;
}

function normalizeDoc(doc) {
  if (!doc) return doc;
  const { __v, ...rest } = doc;
  return { ...rest, id: String(rest._id) };
}

function parsePagination(query) {
  const hasPaging = query.page !== undefined || query.limit !== undefined;
  if (!hasPaging) return null;
  const page = Math.max(1, parseInt(query.page, 10) || 1);
  const limit = Math.max(1, Math.min(50, parseInt(query.limit, 10) || 10));
  return { page, limit, skip: (page - 1) * limit };
}

router.get('/portfolio', async (req, res, next) => {
  try {
    const cacheKey = 'public:portfolio';
    let payload = await cache.get(cacheKey);
    if (payload) {
      res.setHeader('X-Cache', 'HIT');
    } else {
      const [profile, skills, projects, experiences, education] = await Promise.all([
        Profile.findOne().sort({ createdAt: 1 }).lean().maxTimeMS(DB_QUERY_TIMEOUT_MS),
        Skill.find().sort({ order: 1, createdAt: 1 }).lean().maxTimeMS(DB_QUERY_TIMEOUT_MS),
        Project.find().sort({ order: 1, createdAt: 1 }).lean().maxTimeMS(DB_QUERY_TIMEOUT_MS),
        Experience.find().sort({ order: 1, createdAt: 1 }).lean().maxTimeMS(DB_QUERY_TIMEOUT_MS),
        Education.find().sort({ order: 1, createdAt: 1 }).lean().maxTimeMS(DB_QUERY_TIMEOUT_MS),
      ]);

      payload = {
        profile: normalizeDoc(profile),
        skills: skills.map(normalizeDoc),
        projects: projects.map(normalizeDoc),
        experiences: experiences.map(normalizeDoc),
        education: education.map(normalizeDoc),
      };
      await cache.set(cacheKey, payload, PUBLIC_CACHE_TTL_SEC);
      res.setHeader('X-Cache', 'MISS');
    }

    if (setPublicCacheHeaders(req, res, payload, 30)) return undefined;
    return res.json(payload);
  } catch (err) {
    return next(err);
  }
});

router.get('/projects', async (req, res, next) => {
  try {
    const q = String(req.query.q || '').trim().toLowerCase().slice(0, 80);
    const category = String(req.query.category || '').trim().toLowerCase().slice(0, 60);
    const paging = parsePagination(req.query);

    const cacheKey = `public:projects:all`;
    let projects = await cache.get(cacheKey);
    if (!projects) {
      const rows = await Project.find().sort({ order: 1, createdAt: 1 }).lean().maxTimeMS(DB_QUERY_TIMEOUT_MS);
      projects = rows.map(normalizeDoc);
      await cache.set(cacheKey, projects, PUBLIC_CACHE_TTL_SEC);
      res.setHeader('X-Cache', 'MISS');
    } else {
      res.setHeader('X-Cache', 'HIT');
    }

    let filtered = projects;
    if (category && category !== 'all') {
      filtered = filtered.filter((p) => String(p.category || '').toLowerCase().includes(category));
    }
    if (q) {
      filtered = filtered.filter(
        (p) =>
          String(p.title || '').toLowerCase().includes(q) ||
          String(p.summary || '').toLowerCase().includes(q) ||
          String(p.techStack || '').toLowerCase().includes(q) ||
          String(p.category || '').toLowerCase().includes(q),
      );
    }

    if (paging) {
      const total = filtered.length;
      const items = filtered.slice(paging.skip, paging.skip + paging.limit);
      const response = {
        items,
        pagination: {
          page: paging.page,
          limit: paging.limit,
          total,
          totalPages: Math.max(1, Math.ceil(total / paging.limit)),
        },
      };
      if (setPublicCacheHeaders(req, res, response, 30)) return undefined;
      return res.json(response);
    }

    if (setPublicCacheHeaders(req, res, filtered, 30)) return undefined;
    return res.json(filtered);
  } catch (err) {
    return next(err);
  }
});

router.get('/projects/:id', validateObjectId('id'), async (req, res, next) => {
  try {
    const cacheKey = `public:project:${req.params.id}`;
    let project = await cache.get(cacheKey);
    if (project) {
      res.setHeader('X-Cache', 'HIT');
    } else {
      const row = await Project.findById(req.params.id).lean().maxTimeMS(DB_QUERY_TIMEOUT_MS);
      if (!row) return res.status(404).json({ error: 'Project not found.' });
      project = normalizeDoc(row);
      await cache.set(cacheKey, project, PUBLIC_CACHE_TTL_SEC);
      res.setHeader('X-Cache', 'MISS');
    }

    if (setPublicCacheHeaders(req, res, project, 60)) return undefined;
    return res.json(project);
  } catch (err) {
    return next(err);
  }
});

router.get('/skills', async (req, res, next) => {
  try {
    const cacheKey = 'public:skills';
    let skills = await cache.get(cacheKey);
    if (skills) {
      res.setHeader('X-Cache', 'HIT');
    } else {
      const rows = await Skill.find().sort({ order: 1, createdAt: 1 }).lean().maxTimeMS(DB_QUERY_TIMEOUT_MS);
      skills = rows.map(normalizeDoc);
      await cache.set(cacheKey, skills, PUBLIC_CACHE_TTL_SEC);
      res.setHeader('X-Cache', 'MISS');
    }

    const paging = parsePagination(req.query);
    if (paging) {
      const total = skills.length;
      const items = skills.slice(paging.skip, paging.skip + paging.limit);
      return res.json({
        items,
        pagination: {
          page: paging.page,
          limit: paging.limit,
          total,
          totalPages: Math.max(1, Math.ceil(total / paging.limit)),
        },
      });
    }

    if (setPublicCacheHeaders(req, res, skills, 60)) return undefined;
    return res.json(skills);
  } catch (err) {
    return next(err);
  }
});

router.get('/resume', async (_req, res, next) => {
  try {
    res.setHeader('Cache-Control', 'no-store');
    const profile = await Profile.findOne().sort({ createdAt: 1 }).lean().maxTimeMS(DB_QUERY_TIMEOUT_MS);

    if (profile?.resumeFileName) {
      const safeFileName = path.basename(profile.resumeFileName);
      const fullPath = path.join(UPLOADS_DIR, safeFileName);
      if (fs.existsSync(fullPath)) {
        const downloadName =
          profile.resumeOriginalName ||
          `${(profile.name || 'Portfolio').replace(/\s+/g, '-')}-Resume${path.extname(safeFileName)}`;
        return res.download(fullPath, downloadName);
      }
    }

    const [skills, projects, experiences, education] = await Promise.all([
      Skill.find().sort({ order: 1 }).lean().maxTimeMS(DB_QUERY_TIMEOUT_MS),
      Project.find().sort({ order: 1 }).lean().maxTimeMS(DB_QUERY_TIMEOUT_MS),
      Experience.find().sort({ order: 1 }).lean().maxTimeMS(DB_QUERY_TIMEOUT_MS),
      Education.find().sort({ order: 1 }).lean().maxTimeMS(DB_QUERY_TIMEOUT_MS),
    ]);

    const name = profile?.name || 'Portfolio';
    const techSkills = skills.filter((s) => s.category !== 'Soft Skills');
    const softSkills = skills.filter((s) => s.category === 'Soft Skills');

    const lines = [
      name.toUpperCase(),
      profile?.role || 'Web Developer',
      '========================================',
      profile?.phone ? `Phone: ${profile.phone}` : null,
      profile?.email ? `Email: ${profile.email}` : null,
      profile?.address ? `Address: ${profile.address}` : null,
      '',
      'PROFILE SUMMARY',
      '---------------',
      profile?.aboutText || profile?.bio || '',
      '',
      'WORK EXPERIENCE',
      '---------------',
      ...experiences.flatMap((exp) => [
        `${exp.role} | ${exp.company} | Duration: ${exp.duration} | ${exp.period}`,
        ...(exp.highlights || []).map((h) => `  • ${h}`),
        '',
      ]),
      'PROJECTS',
      '--------',
      ...projects.flatMap((p) => [
        `${p.title} (${p.year})`,
        `Tech Stack: ${p.techStack || p.category}`,
        p.summary,
        ...(p.highlights || []).map((h) => `  • ${h}`),
        '',
      ]),
      'EXPERTISE / TECHNICAL SKILLS',
      '----------------------------',
      ...techSkills.map((s) => `  • ${s.name}`),
      '',
      'SOFT SKILLS',
      '-----------',
      ...softSkills.map((s) => `  • ${s.name}`),
      '',
      'EDUCATION',
      '---------',
      ...education.map((e) => `  • ${e.degree} — ${e.institution} | ${e.yearOrStatus}`),
    ].filter((line) => line !== null);

    res.setHeader('Content-Type', 'text/plain; charset=utf-8');
    res.setHeader(
      'Content-Disposition',
      `attachment; filename="${name.toLowerCase().replace(/[^a-z0-9]+/g, '-')}-resume.txt"`,
    );
    return res.send(lines.join('\n'));
  } catch (err) {
    return next(err);
  }
});

router.post(
  '/contact',
  contactLimiter,
  createIdempotencyMiddleware('contact'),
  (req, res, next) => {
    // Silent anti-spam honeypot
    if (req.body && typeof req.body.companyWebsite === 'string' && req.body.companyWebsite.trim() !== '') {
      return res.status(200).json({
        emailQueued: false,
        message: 'Message received! Thank you for reaching out.',
      });
    }
    return next();
  },
  validateBody(contactSchema),
  async (req, res, next) => {
    try {
      const saved = await Message.create(req.validated);

      // Dispatch email notification asynchronously on background job queue so users never wait on SMTP/API latency
      const job = jobQueue.enqueue(
        'contact-notification-email',
        { messageId: String(saved._id), snapshot: saved.toObject ? saved.toObject() : saved },
        async ({ snapshot }) => {
          const [profile, admin] = await Promise.all([
            Profile.findOne().sort({ createdAt: 1 }).lean().maxTimeMS(DB_QUERY_TIMEOUT_MS),
            Admin.findOne().sort({ createdAt: 1 }).lean().maxTimeMS(DB_QUERY_TIMEOUT_MS),
          ]);
          const ownerEmail =
            profile?.email?.trim() ||
            admin?.email?.trim() ||
            process.env.ADMIN_EMAIL?.trim() ||
            process.env.SMTP_USER?.trim() ||
            '';

          if (!ownerEmail) return;
          await sendContactNotificationEmail(snapshot, ownerEmail, {
            brandName: profile?.name ? `${profile.name} Portfolio` : 'Portfolio',
            brandInitials: profile?.brandInitials || '',
          });
        },
      );

      logger.info('Contact message stored and email job queued', {
        requestId: req.requestId,
        messageId: String(saved._id),
        jobId: job.id,
      });

      return res.status(201).json({
        id: saved.id,
        emailQueued: true,
        jobId: job.id,
        message: 'Message received! Thank you for reaching out.',
      });
    } catch (err) {
      return next(err);
    }
  },
);

module.exports = router;
