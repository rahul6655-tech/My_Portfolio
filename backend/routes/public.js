const fs = require('node:fs');
const path = require('node:path');
const express = require('express');
const rateLimit = require('express-rate-limit');
const Profile = require('../models/Profile');
const Admin = require('../models/Admin');
const Skill = require('../models/Skill');
const Project = require('../models/Project');
const Experience = require('../models/Experience');
const Education = require('../models/Education');
const Message = require('../models/Message');
const { contactSchema, validateBody } = require('../middleware/validate');
const { UPLOADS_DIR } = require('../middleware/upload');
const { sendContactNotificationEmail } = require('../utils/mailer');

const router = express.Router();

const contactLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 5,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Too many messages sent recently. Please wait 15 minutes and try again.' },
});

router.get('/portfolio', async (_req, res, next) => {
  try {
    const [profile, skills, projects, experiences, education] = await Promise.all([
      Profile.findOne().sort({ createdAt: 1 }),
      Skill.find().sort({ order: 1, createdAt: 1 }),
      Project.find().sort({ order: 1, createdAt: 1 }),
      Experience.find().sort({ order: 1, createdAt: 1 }),
      Education.find().sort({ order: 1, createdAt: 1 }),
    ]);

    res.json({
      profile,
      skills,
      projects,
      experiences,
      education,
    });
  } catch (err) {
    next(err);
  }
});

router.get('/projects', async (_req, res, next) => {
  try {
    const projects = await Project.find().sort({ order: 1, createdAt: 1 });
    res.json(projects);
  } catch (err) {
    next(err);
  }
});

router.get('/projects/:id', async (req, res, next) => {
  try {
    const project = await Project.findById(req.params.id);
    if (!project) return res.status(404).json({ error: 'Project not found.' });
    res.json(project);
  } catch (err) {
    next(err);
  }
});

router.get('/skills', async (_req, res, next) => {
  try {
    const skills = await Skill.find().sort({ order: 1, createdAt: 1 });
    res.json(skills);
  } catch (err) {
    next(err);
  }
});

router.get('/resume', async (_req, res, next) => {
  try {
    res.setHeader('Cache-Control', 'no-store');
    const profile = await Profile.findOne().sort({ createdAt: 1 });

    // Serve the real uploaded PDF/DOC/DOCX resume if Admin uploaded one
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

    // Fallback: auto-generate resume text from live MongoDB data
    const [skills, projects, experiences, education] = await Promise.all([
      Skill.find().sort({ order: 1 }),
      Project.find().sort({ order: 1 }),
      Experience.find().sort({ order: 1 }),
      Education.find().sort({ order: 1 }),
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
    res.send(lines.join('\n'));
  } catch (err) {
    next(err);
  }
});

router.post('/contact', contactLimiter, (req, res, next) => {
  // Silent anti-spam honeypot: bots that fill the hidden field get a fake 200 without DB write or email
  if (req.body && typeof req.body.companyWebsite === 'string' && req.body.companyWebsite.trim() !== '') {
    return res.status(200).json({
      emailDelivered: false,
      message: 'Message received! Thank you for reaching out.',
    });
  }
  return next();
}, validateBody(contactSchema), async (req, res, next) => {
  try {
    const saved = await Message.create(req.validated);

    // Also notify the portfolio owner via email (without blocking/failing DB save if SMTP has a hiccup)
    let emailDelivered = false;
    try {
      const [profile, admin] = await Promise.all([
        Profile.findOne().sort({ createdAt: 1 }).lean(),
        Admin.findOne().sort({ createdAt: 1 }).lean(),
      ]);
      const ownerEmail =
        profile?.email?.trim() ||
        admin?.email?.trim() ||
        process.env.ADMIN_EMAIL?.trim() ||
        process.env.SMTP_USER?.trim() ||
        '';

      if (ownerEmail) {
        const result = await sendContactNotificationEmail(saved, ownerEmail, {
          brandName: profile?.name ? `${profile.name} Portfolio` : 'Portfolio',
          brandInitials: profile?.brandInitials || '',
        });
        emailDelivered = result.deliveredVia === 'email';
      }
    } catch (mailErr) {
      console.error('[contact email notification failed]', mailErr.message);
    }

    res.status(201).json({
      id: saved.id,
      emailDelivered,
      message: 'Message received! Thank you for reaching out.',
    });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
