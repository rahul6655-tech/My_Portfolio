const fs = require('node:fs/promises');
const path = require('node:path');
const express = require('express');
const bcrypt = require('bcryptjs');
const Admin = require('../models/Admin');
const AdminSession = require('../models/AdminSession');
const Profile = require('../models/Profile');
const Skill = require('../models/Skill');
const Project = require('../models/Project');
const Experience = require('../models/Experience');
const Education = require('../models/Education');
const Message = require('../models/Message');
const { destroyOtherAdminSessions, requireAdminAuth } = require('../middleware/auth');
const {
  uploadImage,
  uploadResume,
  verifyImageContent,
  verifyResumeContent,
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
} = require('../middleware/validate');

const router = express.Router();

// Every route below requires a live MongoDB-backed AdminSession + 2FA-verified Bearer JWT
router.use(requireAdminAuth);

// Safely remove an uploaded file inside /uploads (never touches /images/* or external URLs)
async function safeDeleteUpload(urlOrName) {
  if (!urlOrName) return;
  const isUploadUrl = String(urlOrName).startsWith('/uploads/');
  const rawName = isUploadUrl ? String(urlOrName).slice('/uploads/'.length) : null;
  if (!rawName || rawName.includes('..') || rawName.includes('/') || rawName.includes('\\')) return;
  const target = path.join(UPLOADS_DIR, path.basename(rawName));
  await fs.rm(target, { force: true }).catch(() => {});
}

// Keeps order values strictly unique & sequential (1, 2, 3, ...) with zero duplicates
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

router.get('/overview', async (req, res, next) => {
  try {
    const [admin, profile, skills, projects, experiences, education, messages, activeSessionsCount] =
      await Promise.all([
        Admin.findOne().sort({ createdAt: 1 }),
        Profile.findOne().sort({ createdAt: 1 }),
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

router.post('/upload', uploadImage.single('image'), verifyImageContent, (req, res) => {
  if (!req.file) return res.status(400).json({ error: 'Please select an image file.' });
  return res.status(201).json({ url: `/uploads/${req.file.filename}` });
});

router.post('/upload-resume', uploadResume.single('resume'), verifyResumeContent, async (req, res, next) => {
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

    return res.status(201).json({
      message: 'Resume uploaded successfully!',
      resumeUrl: '/api/public/resume',
      resumeFileName: profile.resumeFileName,
      resumeOriginalName: profile.resumeOriginalName,
    });
  } catch (err) {
    return next(err);
  }
});

router.delete('/resume', async (_req, res, next) => {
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
router.post('/skills', validateBody(skillSchema), async (req, res, next) => {
  try {
    const created = await Skill.create(req.validated);
    await rebalanceOrders(Skill, created._id, req.validated.order);
    const refreshed = await Skill.findById(created._id);
    res.status(201).json(refreshed);
  } catch (err) {
    next(err);
  }
});

router.put('/skills/:id', validateBody(skillSchema), async (req, res, next) => {
  try {
    const updated = await Skill.findByIdAndUpdate(req.params.id, req.validated, { new: true, runValidators: true });
    if (!updated) return res.status(404).json({ error: 'Skill not found.' });
    await rebalanceOrders(Skill, updated._id, req.validated.order);
    const refreshed = await Skill.findById(updated._id);
    res.json(refreshed);
  } catch (err) {
    next(err);
  }
});

router.delete('/skills/:id', async (req, res, next) => {
  try {
    const deleted = await Skill.findByIdAndDelete(req.params.id);
    if (!deleted) return res.status(404).json({ error: 'Skill not found.' });
    await rebalanceOrders(Skill);
    res.json({ ok: true });
  } catch (err) {
    next(err);
  }
});

/* Projects CRUD */
router.post('/projects', validateBody(projectSchema), async (req, res, next) => {
  try {
    const data = {
      ...req.validated,
      headline: req.validated.headline || req.validated.title,
      detailCategory: req.validated.detailCategory || req.validated.techStack || req.validated.category,
    };
    const created = await Project.create(data);
    await rebalanceOrders(Project, created._id, req.validated.order);
    const refreshed = await Project.findById(created._id);
    res.status(201).json(refreshed);
  } catch (err) {
    next(err);
  }
});

router.put('/projects/:id', validateBody(projectSchema), async (req, res, next) => {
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
    const refreshed = await Project.findById(updated._id);
    res.json(refreshed);
  } catch (err) {
    next(err);
  }
});

router.delete('/projects/:id', async (req, res, next) => {
  try {
    const deleted = await Project.findByIdAndDelete(req.params.id);
    if (!deleted) return res.status(404).json({ error: 'Project not found.' });
    await safeDeleteUpload(deleted.thumbnailUrl);
    await rebalanceOrders(Project);
    res.json({ ok: true });
  } catch (err) {
    next(err);
  }
});

/* Work Experience CRUD */
router.post('/experiences', validateBody(experienceSchema), async (req, res, next) => {
  try {
    const created = await Experience.create(req.validated);
    await rebalanceOrders(Experience, created._id, req.validated.order);
    const refreshed = await Experience.findById(created._id);
    res.status(201).json(refreshed);
  } catch (err) {
    next(err);
  }
});

router.put('/experiences/:id', validateBody(experienceSchema), async (req, res, next) => {
  try {
    const updated = await Experience.findByIdAndUpdate(req.params.id, req.validated, { new: true, runValidators: true });
    if (!updated) return res.status(404).json({ error: 'Experience not found.' });
    await rebalanceOrders(Experience, updated._id, req.validated.order);
    const refreshed = await Experience.findById(updated._id);
    res.json(refreshed);
  } catch (err) {
    next(err);
  }
});

router.delete('/experiences/:id', async (req, res, next) => {
  try {
    const deleted = await Experience.findByIdAndDelete(req.params.id);
    if (!deleted) return res.status(404).json({ error: 'Experience not found.' });
    await rebalanceOrders(Experience);
    res.json({ ok: true });
  } catch (err) {
    next(err);
  }
});

/* Education CRUD */
router.post('/education', validateBody(educationSchema), async (req, res, next) => {
  try {
    const created = await Education.create(req.validated);
    await rebalanceOrders(Education, created._id, req.validated.order);
    const refreshed = await Education.findById(created._id);
    res.status(201).json(refreshed);
  } catch (err) {
    next(err);
  }
});

router.put('/education/:id', validateBody(educationSchema), async (req, res, next) => {
  try {
    const updated = await Education.findByIdAndUpdate(req.params.id, req.validated, { new: true, runValidators: true });
    if (!updated) return res.status(404).json({ error: 'Education record not found.' });
    await rebalanceOrders(Education, updated._id, req.validated.order);
    const refreshed = await Education.findById(updated._id);
    res.json(refreshed);
  } catch (err) {
    next(err);
  }
});

router.delete('/education/:id', async (req, res, next) => {
  try {
    const deleted = await Education.findByIdAndDelete(req.params.id);
    if (!deleted) return res.status(404).json({ error: 'Education record not found.' });
    await rebalanceOrders(Education);
    res.json({ ok: true });
  } catch (err) {
    next(err);
  }
});

/* Profile */
router.put('/profile', validateBody(profileSchema), async (req, res, next) => {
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
    res.json(profile);
  } catch (err) {
    next(err);
  }
});

/* Contact Messages */
router.patch('/messages/:id/read', async (req, res, next) => {
  try {
    const read = req.body && req.body.read !== undefined ? Boolean(req.body.read) : true;
    const updated = await Message.findByIdAndUpdate(req.params.id, { read }, { new: true });
    if (!updated) return res.status(404).json({ error: 'Message not found.' });
    res.json(updated);
  } catch (err) {
    next(err);
  }
});

router.delete('/messages/:id', async (req, res, next) => {
  try {
    const deleted = await Message.findByIdAndDelete(req.params.id);
    if (!deleted) return res.status(404).json({ error: 'Message not found.' });
    res.json({ ok: true });
  } catch (err) {
    next(err);
  }
});

/* Security: Password Update */
router.post('/security/password', validateBody(passwordChangeSchema), async (req, res, next) => {
  try {
    const { currentPassword, newPassword } = req.validated;
    const admin = await Admin.findOne({ email: req.adminUser.sub.toLowerCase() });
    if (!admin) return res.status(404).json({ error: 'Admin account not found.' });

    const valid = await bcrypt.compare(currentPassword, admin.passwordHash);
    if (!valid) return res.status(401).json({ error: 'Current password is incorrect.' });

    admin.passwordHash = await bcrypt.hash(newPassword, 10);
    await admin.save();
    await destroyOtherAdminSessions(admin._id, req.adminSession?._id);
    res.json({ message: 'Admin password updated. All other active sessions were signed out.' });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
