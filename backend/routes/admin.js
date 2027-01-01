const fs = require('node:fs/promises');
const path = require('node:path');
const express = require('express');
const rateLimit = require('express-rate-limit');
const Admin = require('../models/Admin');
const AdminSession = require('../models/AdminSession');
const Profile = require('../models/Profile');
const Skill = require('../models/Skill');
const Project = require('../models/Project');
const Experience = require('../models/Experience');
const Education = require('../models/Education');
const Message = require('../models/Message');
const { destroyOtherAdminSessions, requireAdminAuth } = require('../middleware/auth');
const { requirePermission } = require('../middleware/rbac');
const { createIdempotencyMiddleware } = require('../middleware/idempotency');
const { getMetricsSnapshot } = require('../middleware/metrics');
const {
  uploadImage,
  uploadResume,
  verifyImageContent,
  verifyResumeContent,
  convertUploadedImageToWebP,
  UPLOADS_DIR,
} = require('../middleware/upload');
const {
  educationSchema,
  experienceSchema,
  passwordChangeSchema,
  profileSchema,
  projectSchema,
  skillSchema,
  validateBody,
  validateObjectId,
} = require('../middleware/validate');
const { hashPassword, verifyPassword } = require('../utils/password');
const cache = require('../utils/cache');
const jobQueue = require('../utils/jobQueue');
const { getEmailBreakerStats } = require('../utils/mailer');

const router = express.Router();

const uploadLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 30,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Too many file uploads. Please wait a few minutes and try again.' },
});

// Every route below requires a live MongoDB-backed AdminSession + 2FA-verified JWT
router.use(requireAdminAuth);

async function invalidatePublicCache() {
  await cache.delByPrefix('public:');
}

async function safeDeleteUpload(urlOrName) {
  if (!urlOrName) return;
  const isUploadUrl = String(urlOrName).startsWith('/uploads/');
  const rawName = isUploadUrl ? String(urlOrName).slice('/uploads/'.length) : null;
  if (!rawName || rawName.includes('..') || rawName.includes('/') || rawName.includes('\\')) return;
  const target = path.join(UPLOADS_DIR, path.basename(rawName));
  await fs.rm(target, { force: true }).catch(() => {});
}

async function rebalanceOrders(Model, targetId = null, desiredOrder = null) {
  const docs = await Model.find({}, { _id: 1, order: 1, createdAt: 1 }).sort({ order: 1, createdAt: 1 });
  let orderedIds = docs.map((d) => String(d._id));

  if (targetId && desiredOrder !== null && desiredOrder !== undefined) {
    const idStr = String(targetId);
    orderedIds = orderedIds.filter((id) => id !== idStr);
    const clampedIdx = Math.max(0, Math.min(orderedIds.length, Math.round(Number(desiredOrder)) - 1));
    orderedIds.splice(clampedIdx, 0, idStr);
  }

  const ops = orderedIds.map((id, idx) => ({
    updateOne: {
      filter: { _id: id },
      update: { $set: { order: idx + 1 } },
    },
  }));

  if (ops.length > 0) {
    await Model.bulkWrite(ops);
  }
}

router.get('/overview', requirePermission('dashboard:read'), async (_req, res, next) => {
  try {
    const [admin, profile, skills, projects, experiences, education, messages, activeSessionsCount] =
      await Promise.all([
        Admin.findOne().sort({ createdAt: 1 }).lean(),
        Profile.findOne().sort({ createdAt: 1 }).lean(),
        Skill.find().sort({ order: 1, createdAt: 1 }),
        Project.find().sort({ order: 1, createdAt: 1 }),
        Experience.find().sort({ order: 1, createdAt: 1 }),
        Education.find().sort({ order: 1, createdAt: 1 }),
        Message.find().sort({ createdAt: -1 }),
        AdminSession.countDocuments({ expiresAt: { $gt: new Date() } }),
      ]);

    res.json({
      stats: {
        projectsCount: projects.length,
        featuredProjectsCount: projects.filter((p) => p.featured).length,
        skillsCount: skills.length,
        experiencesCount: experiences.length,
        educationCount: education.length,
        unreadMessagesCount: messages.filter((m) => !m.read).length,
        totalMessagesCount: messages.length,
        activeSessionsCount,
        twoFactorEnabled: Boolean(admin?.twoFactorEnabled),
        hasUploadedResume: Boolean(profile?.resumeFileName),
      },
      profile,
      skills,
      projects,
      experiences,
      education,
      messages,
    });
  } catch (err) {
    next(err);
  }
});

router.get('/metrics', requirePermission('metrics:read'), (_req, res) => {
  res.json({
    http: getMetricsSnapshot(),
    cache: cache.getStats(),
    jobQueue: jobQueue.getStats(),
    circuitBreakers: {
      email: getEmailBreakerStats(),
    },
  });
});

router.post(
  '/upload',
  requirePermission('uploads:write'),
  uploadLimiter,
  uploadImage.single('image'),
  verifyImageContent,
  convertUploadedImageToWebP,
  (req, res) => {
    if (!req.file) return res.status(400).json({ error: 'Please select an image file.' });
    return res.status(201).json({
      url: `/uploads/${req.file.filename}`,
      format: req.file.mimetype,
    });
  },
);

router.post(
  '/upload-resume',
  requirePermission('uploads:write'),
  uploadLimiter,
  uploadResume.single('resume'),
  verifyResumeContent,
  async (req, res, next) => {
    try {
      if (!req.file) return res.status(400).json({ error: 'Please select a PDF, DOC, or DOCX resume file.' });

      const profile = await Profile.findOne().sort({ createdAt: 1 });
      if (!profile) return res.status(404).json({ error: 'Profile not found.' });

      if (profile.resumeFileName) {
        await safeDeleteUpload(`/uploads/${path.basename(profile.resumeFileName)}`);
      }

      const safeOriginal = path.basename(req.file.originalname || 'resume.pdf').replace(/[^\w.\- ()]/g, '_');
      profile.resumeFileName = req.file.filename;
      profile.resumeOriginalName = safeOriginal;
      profile.resumeUrl = '/api/public/resume';
      await profile.save();
      await invalidatePublicCache();

      return res.status(201).json({
        message: 'Resume uploaded successfully!',
        resumeUrl: '/api/public/resume',
        resumeFileName: profile.resumeFileName,
        resumeOriginalName: profile.resumeOriginalName,
      });
    } catch (err) {
      return next(err);
    }
  },
);

router.delete('/resume', requirePermission('uploads:write'), async (_req, res, next) => {
  try {
    const profile = await Profile.findOne().sort({ createdAt: 1 });
    if (!profile) return res.status(404).json({ error: 'Profile not found.' });

    if (profile.resumeFileName) {
      await safeDeleteUpload(`/uploads/${path.basename(profile.resumeFileName)}`);
    }

    profile.resumeFileName = '';
    profile.resumeOriginalName = '';
    profile.resumeUrl = '/api/public/resume';
    await profile.save();
    await invalidatePublicCache();

    return res.json({
      message: 'Uploaded resume removed. Download now uses the auto-generated resume.',
      resumeUrl: '/api/public/resume',
      resumeFileName: '',
      resumeOriginalName: '',
    });
  } catch (err) {
    return next(err);
  }
});

/* Skills CRUD */
router.post(
  '/skills',
  requirePermission('skills:write'),
  createIdempotencyMiddleware('admin:skills'),
  validateBody(skillSchema),
  async (req, res, next) => {
    try {
      const created = await Skill.create(req.validated);
      await rebalanceOrders(Skill, created._id, req.validated.order);
      await invalidatePublicCache();
      const refreshed = await Skill.findById(created._id);
      res.status(201).json(refreshed);
    } catch (err) {
      next(err);
    }
  },
);

router.put(
  '/skills/:id',
  requirePermission('skills:write'),
  validateObjectId('id'),
  validateBody(skillSchema),
  async (req, res, next) => {
    try {
      const updated = await Skill.findByIdAndUpdate(req.params.id, req.validated, { new: true, runValidators: true });
      if (!updated) return res.status(404).json({ error: 'Skill not found.' });
      await rebalanceOrders(Skill, updated._id, req.validated.order);
      await invalidatePublicCache();
      const refreshed = await Skill.findById(updated._id);
      res.json(refreshed);
    } catch (err) {
      next(err);
    }
  },
);

router.delete(
  '/skills/:id',
  requirePermission('skills:write'),
  validateObjectId('id'),
  async (req, res, next) => {
    try {
      const deleted = await Skill.findByIdAndDelete(req.params.id);
      if (!deleted) return res.status(404).json({ error: 'Skill not found.' });
      await rebalanceOrders(Skill);
      await invalidatePublicCache();
      res.json({ ok: true });
    } catch (err) {
      next(err);
    }
  },
);

/* Projects CRUD */
router.post(
  '/projects',
  requirePermission('projects:write'),
  createIdempotencyMiddleware('admin:projects'),
  validateBody(projectSchema),
  async (req, res, next) => {
    try {
      const data = {
        ...req.validated,
        headline: req.validated.headline || req.validated.title,
        detailCategory: req.validated.detailCategory || req.validated.techStack || req.validated.category,
      };
      const created = await Project.create(data);
      await rebalanceOrders(Project, created._id, req.validated.order);
      await invalidatePublicCache();
      const refreshed = await Project.findById(created._id);
      res.status(201).json(refreshed);
    } catch (err) {
      next(err);
    }
  },
);

router.put(
  '/projects/:id',
  requirePermission('projects:write'),
  validateObjectId('id'),
  validateBody(projectSchema),
  async (req, res, next) => {
    try {
      const existing = await Project.findById(req.params.id);
      if (!existing) return res.status(404).json({ error: 'Project not found.' });

      const data = {
        ...req.validated,
        headline: req.validated.headline || req.validated.title,
        detailCategory: req.validated.detailCategory || req.validated.techStack || req.validated.category,
      };
      const updated = await Project.findByIdAndUpdate(req.params.id, data, { new: true, runValidators: true });
      if (existing.thumbnailUrl !== updated.thumbnailUrl) {
        await safeDeleteUpload(existing.thumbnailUrl);
      }

      await rebalanceOrders(Project, updated._id, req.validated.order);
      await invalidatePublicCache();
      const refreshed = await Project.findById(updated._id);
      res.json(refreshed);
    } catch (err) {
      next(err);
    }
  },
);

router.delete(
  '/projects/:id',
  requirePermission('projects:write'),
  validateObjectId('id'),
  async (req, res, next) => {
    try {
      const deleted = await Project.findByIdAndDelete(req.params.id);
      if (!deleted) return res.status(404).json({ error: 'Project not found.' });
      await safeDeleteUpload(deleted.thumbnailUrl);
      await rebalanceOrders(Project);
      await invalidatePublicCache();
      res.json({ ok: true });
    } catch (err) {
      next(err);
    }
  },
);

/* Work Experience CRUD */
router.post(
  '/experiences',
  requirePermission('experience:write'),
  createIdempotencyMiddleware('admin:experiences'),
  validateBody(experienceSchema),
  async (req, res, next) => {
    try {
      const created = await Experience.create(req.validated);
      await rebalanceOrders(Experience, created._id, req.validated.order);
      await invalidatePublicCache();
      const refreshed = await Experience.findById(created._id);
      res.status(201).json(refreshed);
    } catch (err) {
      next(err);
    }
  },
);

router.put(
  '/experiences/:id',
  requirePermission('experience:write'),
  validateObjectId('id'),
  validateBody(experienceSchema),
  async (req, res, next) => {
    try {
      const updated = await Experience.findByIdAndUpdate(req.params.id, req.validated, { new: true, runValidators: true });
      if (!updated) return res.status(404).json({ error: 'Experience not found.' });
      await rebalanceOrders(Experience, updated._id, req.validated.order);
      await invalidatePublicCache();
      const refreshed = await Experience.findById(updated._id);
      res.json(refreshed);
    } catch (err) {
      next(err);
    }
  },
);

router.delete(
  '/experiences/:id',
  requirePermission('experience:write'),
  validateObjectId('id'),
  async (req, res, next) => {
    try {
      const deleted = await Experience.findByIdAndDelete(req.params.id);
      if (!deleted) return res.status(404).json({ error: 'Experience not found.' });
      await rebalanceOrders(Experience);
      await invalidatePublicCache();
      res.json({ ok: true });
    } catch (err) {
      next(err);
    }
  },
);

/* Education CRUD */
router.post(
  '/education',
  requirePermission('education:write'),
  createIdempotencyMiddleware('admin:education'),
  validateBody(educationSchema),
  async (req, res, next) => {
    try {
      const created = await Education.create(req.validated);
      await rebalanceOrders(Education, created._id, req.validated.order);
      await invalidatePublicCache();
      const refreshed = await Education.findById(created._id);
      res.status(201).json(refreshed);
    } catch (err) {
      next(err);
    }
  },
);

router.put(
  '/education/:id',
  requirePermission('education:write'),
  validateObjectId('id'),
  validateBody(educationSchema),
  async (req, res, next) => {
    try {
      const updated = await Education.findByIdAndUpdate(req.params.id, req.validated, { new: true, runValidators: true });
      if (!updated) return res.status(404).json({ error: 'Education record not found.' });
      await rebalanceOrders(Education, updated._id, req.validated.order);
      await invalidatePublicCache();
      const refreshed = await Education.findById(updated._id);
      res.json(refreshed);
    } catch (err) {
      next(err);
    }
  },
);

router.delete(
  '/education/:id',
  requirePermission('education:write'),
  validateObjectId('id'),
  async (req, res, next) => {
    try {
      const deleted = await Education.findByIdAndDelete(req.params.id);
      if (!deleted) return res.status(404).json({ error: 'Education record not found.' });
      await rebalanceOrders(Education);
      await invalidatePublicCache();
      res.json({ ok: true });
    } catch (err) {
      next(err);
    }
  },
);

/* Profile */
router.put('/profile', requirePermission('profile:write'), validateBody(profileSchema), async (req, res, next) => {
  try {
    let profile = await Profile.findOne().sort({ createdAt: 1 });
    if (!profile) {
      profile = await Profile.create(req.validated);
    } else {
      const oldAvatar = profile.avatarUrl;
      const oldLogo = profile.logoUrl;
      Object.assign(profile, req.validated);
      await profile.save();
      if (oldAvatar && oldAvatar !== profile.avatarUrl) {
        await safeDeleteUpload(oldAvatar);
      }
      if (oldLogo && oldLogo !== profile.logoUrl) {
        await safeDeleteUpload(oldLogo);
      }
    }
    await invalidatePublicCache();
    res.json(profile);
  } catch (err) {
    next(err);
  }
});

/* Contact Messages (with optional pagination) */
router.get('/messages', requirePermission('messages:read'), async (req, res, next) => {
  try {
    const page = Math.max(1, parseInt(req.query.page, 10) || 1);
    const limit = Math.max(1, Math.min(100, parseInt(req.query.limit, 10) || 20));
    const [items, total] = await Promise.all([
      Message.find()
        .sort({ createdAt: -1 })
        .skip((page - 1) * limit)
        .limit(limit),
      Message.countDocuments(),
    ]);
    res.json({
      items,
      pagination: { page, limit, total, totalPages: Math.max(1, Math.ceil(total / limit)) },
    });
  } catch (err) {
    next(err);
  }
});

router.patch(
  '/messages/:id/read',
  requirePermission('messages:write'),
  validateObjectId('id'),
  async (req, res, next) => {
    try {
      const read = req.body && req.body.read !== undefined ? Boolean(req.body.read) : true;
      const updated = await Message.findByIdAndUpdate(req.params.id, { read }, { new: true });
      if (!updated) return res.status(404).json({ error: 'Message not found.' });
      res.json(updated);
    } catch (err) {
      next(err);
    }
  },
);

router.delete(
  '/messages/:id',
  requirePermission('messages:delete'),
  validateObjectId('id'),
  async (req, res, next) => {
    try {
      const deleted = await Message.findByIdAndDelete(req.params.id);
      if (!deleted) return res.status(404).json({ error: 'Message not found.' });
      res.json({ ok: true });
    } catch (err) {
      next(err);
    }
  },
);

/* Security: Password Update (Argon2id + legacy bcrypt verification) */
router.post(
  '/security/password',
  requirePermission('security:manage'),
  validateBody(passwordChangeSchema),
  async (req, res, next) => {
    try {
      const { currentPassword, newPassword } = req.validated;
      const admin = await Admin.findOne({ email: req.adminUser.sub.toLowerCase() });
      if (!admin) return res.status(404).json({ error: 'Admin account not found.' });

      const { valid } = await verifyPassword(admin.passwordHash, currentPassword);
      if (!valid) return res.status(401).json({ error: 'Current password is incorrect.' });

      admin.passwordHash = await hashPassword(newPassword);
      await admin.save();
      await destroyOtherAdminSessions(admin._id, req.adminSession?._id);
      res.json({ message: 'Admin password updated with Argon2id. All other active sessions were signed out.' });
    } catch (err) {
      next(err);
    }
  },
);

module.exports = router;
