const mongoose = require('mongoose');
const Yup = require('yup');

function isSafeHttpUrl(v) {
  if (!v) return true;
  try {
    const parsed = new URL(v);
    return ['http:', 'https:'].includes(parsed.protocol);
  } catch {
    return false;
  }
}

function isSafeMediaPath(v) {
  if (!v) return true;
  if (v.startsWith('/images/') || v.startsWith('/uploads/')) return !v.includes('..');
  return isSafeHttpUrl(v);
}

const safeOptionalUrl = Yup.string()
  .trim()
  .max(300)
  .test('valid-url', 'Enter a valid URL (http:// or https://)', isSafeHttpUrl)
  .default('');

const safeMediaUrl = Yup.string()
  .trim()
  .max(500)
  .test('safe-media', 'Use an uploaded file (/uploads/...), local image (/images/...), or http(s) URL', isSafeMediaPath);

const loginSchema = Yup.object({
  email: Yup.string().strict(false).typeError('Enter a valid email address').trim().email('Enter a valid email address').required('Email is required'),
  password: Yup.string().typeError('Password must be text').min(6, 'Password must be at least 6 characters').required('Password is required'),
});

const verify2faSchema = Yup.object({
  tempToken: Yup.string().required('Session token is missing'),
  code: Yup.string()
    .trim()
    .matches(/^\d{6}$/, 'Enter the 6-digit code sent to your email')
    .required('Verification code is required'),
});

const resendOtpSchema = Yup.object({
  tempToken: Yup.string().required('Session token is missing'),
});

const skillSchema = Yup.object({
  name: Yup.string().trim().min(2).max(60).required('Skill name is required'),
  category: Yup.string().trim().min(2).max(40).required('Category is required'),
  level: Yup.number().integer().min(1).max(100).required('Proficiency level (1–100) is required'),
  icon: Yup.string().trim().max(40).default('FaCode'),
  description: Yup.string().trim().max(260).default(''),
  order: Yup.number().integer().min(1, 'Order must be 1 or higher').max(999).default(1),
});

const projectSchema = Yup.object({
  title: Yup.string().trim().min(2).max(100).required('Project title is required'),
  headline: Yup.string().trim().max(160).default(''),
  year: Yup.string().trim().matches(/^\d{4}$/, 'Year must be 4 digits').required('Year is required'),
  category: Yup.string().trim().min(2).max(60).required('Category is required'),
  detailCategory: Yup.string().trim().max(120).default(''),
  techStack: Yup.string().trim().max(180).default(''),
  architectureFlow: Yup.string().trim().max(260).default(''),
  summary: Yup.string().trim().min(10).max(500).required('Summary is required'),
  highlights: Yup.array().of(Yup.string().trim().max(400)).default([]),
  thumbnailUrl: safeMediaUrl.required('Thumbnail image URL is required'),
  featured: Yup.boolean().default(false),
  order: Yup.number().integer().min(1, 'Order must be 1 or higher').max(999).default(1),
  liveUrl: safeOptionalUrl,
  repoUrl: safeOptionalUrl,
  contentBlocks: Yup.array()
    .of(
      Yup.object({
        heading: Yup.string().trim().max(120).default(''),
        subheading: Yup.string().trim().max(120).default(''),
        body: Yup.string().trim().max(2000).default(''),
        imageUrl: safeMediaUrl.default(''),
      }),
    )
    .default([]),
});

const experienceSchema = Yup.object({
  role: Yup.string().trim().min(2).max(100).required('Role is required'),
  company: Yup.string().trim().min(2).max(140).required('Company name is required'),
  duration: Yup.string().trim().min(1).max(60).required('Duration is required'),
  period: Yup.string().trim().min(2).max(60).required('Period is required'),
  highlights: Yup.array().of(Yup.string().trim().max(400)).default([]),
  order: Yup.number().integer().min(1, 'Order must be 1 or higher').max(999).default(1),
});

const educationSchema = Yup.object({
  degree: Yup.string().trim().min(2).max(160).required('Degree or course is required'),
  institution: Yup.string().trim().min(2).max(160).required('Institution name is required'),
  yearOrStatus: Yup.string().trim().min(2).max(80).required('Year or status is required'),
  order: Yup.number().integer().min(1, 'Order must be 1 or higher').max(999).default(1),
});

const profileSchema = Yup.object({
  name: Yup.string().trim().min(2).max(60).required('Name is required'),
  greeting: Yup.string().trim().min(2).max(80).required('Greeting is required'),
  role: Yup.string().trim().min(2).max(80).required('Role is required'),
  bio: Yup.string().trim().min(10).max(800).required('Bio is required'),
  aboutHeadline: Yup.string().trim().max(260).default(''),
  aboutText: Yup.string().trim().max(1200).default(''),
  phone: Yup.string().trim().max(30).default(''),
  email: Yup.string()
    .trim()
    .test('valid-email', 'Enter a valid contact email', (v) => {
      if (!v) return true;
      return Yup.string().email().isValidSync(v);
    })
    .default(''),
  address: Yup.string().trim().max(200).default(''),
  avatarUrl: safeMediaUrl.default(''),
  logoUrl: safeMediaUrl.default(''),
  brandInitials: Yup.string().trim().max(4).default(''),
  resumeUrl: Yup.string().trim().max(500).default('/api/public/resume'),
  copyrightText: Yup.string().trim().max(140).default(''),

  availabilityEnabled: Yup.boolean().default(true),
  availabilityText: Yup.string().trim().max(60).default('Open to Opportunities'),
  typedRoles: Yup.array()
    .of(Yup.string().trim().max(60))
    .max(10)
    .transform((arr) => (Array.isArray(arr) ? arr.map((s) => String(s || '').trim()).filter(Boolean) : []))
    .default([]),
  heroChips: Yup.array()
    .of(Yup.string().trim().max(28))
    .max(3)
    .transform((arr) => (Array.isArray(arr) ? arr.map((s) => String(s || '').trim()).filter(Boolean) : []))
    .default([]),
  highlightsStrip: Yup.array()
    .of(Yup.string().trim().max(80))
    .max(6)
    .transform((arr) => (Array.isArray(arr) ? arr.map((s) => String(s || '').trim()).filter(Boolean) : []))
    .default([]),
  engineeringPillars: Yup.array()
    .of(
      Yup.object({
        title: Yup.string().trim().min(2).max(60).required('Pillar title is required'),
        description: Yup.string().trim().max(200).default(''),
        accent: Yup.string().oneOf(['teal', 'coral', 'indigo', 'emerald']).default('teal'),
      }),
    )
    .max(6)
    .default([]),
  services: Yup.array()
    .of(
      Yup.object({
        title: Yup.string().trim().min(2).max(80).required('Service title is required'),
        tag: Yup.string().trim().max(32).default(''),
        target: Yup.string().trim().max(100).default(''),
        description: Yup.string().trim().max(260).default(''),
        deliverables: Yup.array()
          .of(Yup.string().trim().max(60))
          .max(6)
          .transform((arr) => (Array.isArray(arr) ? arr.map((s) => String(s || '').trim()).filter(Boolean) : []))
          .default([]),
      }),
    )
    .max(6)
    .default([]),
  workflowSteps: Yup.array()
    .of(
      Yup.object({
        title: Yup.string().trim().min(2).max(60).required('Step title is required'),
        description: Yup.string().trim().max(220).default(''),
        deliverable: Yup.string().trim().max(60).default(''),
      }),
    )
    .max(8)
    .default([]),

  projectsPerPage: Yup.number().integer().min(1).max(24).default(3),

  contactIntro: Yup.string().trim().max(320).default(''),
  ctaEyebrow: Yup.string().trim().max(50).default(''),
  ctaTitle: Yup.string().trim().max(120).default(''),
  ctaSubtitle: Yup.string().trim().max(260).default(''),
  ctaButtonText: Yup.string().trim().max(40).default(''),

  showEmailInSocials: Yup.boolean().default(true),
  socials: Yup.object({
    github: safeOptionalUrl,
    linkedin: safeOptionalUrl,
    instagram: safeOptionalUrl,
    twitter: safeOptionalUrl,
    website: safeOptionalUrl,
  }).default({}),

  sections: Yup.object({
    highlights: Yup.boolean().default(true),
    about: Yup.boolean().default(true),
    projects: Yup.boolean().default(true),
    experience: Yup.boolean().default(true),
    education: Yup.boolean().default(true),
    skills: Yup.boolean().default(true),
    services: Yup.boolean().default(true),
    workflow: Yup.boolean().default(true),
    cta: Yup.boolean().default(true),
  }).default({
    highlights: true,
    about: true,
    projects: true,
    experience: true,
    education: true,
    skills: true,
    services: true,
    workflow: true,
    cta: true,
  }),
});

const contactSchema = Yup.object({
  name: Yup.string().trim().min(2, 'Please enter your name').max(80).required('Name is required'),
  email: Yup.string().trim().email('Enter a valid email address').required('Email is required'),
  subject: Yup.string().trim().min(3, 'Subject is too short').max(120).required('Subject is required'),
  message: Yup.string().trim().min(10, 'Message must be at least 10 characters').max(2000).required('Message is required'),
});

const passwordChangeSchema = Yup.object({
  currentPassword: Yup.string().required('Current password is required'),
  newPassword: Yup.string()
    .min(8, 'New password must be at least 8 characters')
    .matches(/[A-Z]/, 'Include at least one uppercase letter')
    .matches(/[0-9]/, 'Include at least one number')
    .required('New password is required'),
});

function validateBody(schema) {
  return async (req, res, next) => {
    try {
      req.validated = await schema.validate(req.body, { abortEarly: false, stripUnknown: true });
      return next();
    } catch (err) {
      const details = {};
      if (Array.isArray(err.inner) && err.inner.length > 0) {
        for (const item of err.inner) {
          if (item.path && !details[item.path]) details[item.path] = item.message;
        }
      }
      const msg = String(err.message || '');
      const cleanMessage = msg.includes('trim is not a function')
        ? 'Invalid input type provided.'
        : msg || 'Validation failed';
      return res.status(400).json({ error: cleanMessage, details });
    }
  };
}

function validateObjectId(paramName = 'id') {
  return (req, res, next) => {
    const value = req.params?.[paramName];
    if (!mongoose.Types.ObjectId.isValid(value)) {
      return res.status(400).json({ error: `Invalid ${paramName} format.` });
    }
    return next();
  };
}

module.exports = {
  loginSchema,
  verify2faSchema,
  resendOtpSchema,
  skillSchema,
  projectSchema,
  experienceSchema,
  educationSchema,
  profileSchema,
  contactSchema,
  passwordChangeSchema,
  validateBody,
  validateObjectId,
};
