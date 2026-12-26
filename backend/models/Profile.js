const mongoose = require('mongoose');

const DEFAULT_TYPED_ROLES = [
  'Web Developer',
  'React.js Developer',
  'MERN Stack Developer',
  'Responsive UI Developer',
  'API Integration Developer',
];

const DEFAULT_HERO_CHIPS = ['React.js', 'Tailwind CSS', 'Node & MongoDB'];

const profileSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    greeting: { type: String, required: true, trim: true },
    role: { type: String, required: true, trim: true },
    bio: { type: String, required: true, trim: true },
    aboutHeadline: {
      type: String,
      default: 'Building clean, responsive, and user-focused web applications with modern React and MERN stack fundamentals.',
      trim: true,
    },
    aboutText: { type: String, default: '', trim: true },
    phone: { type: String, default: '', trim: true },
    email: { type: String, default: '', trim: true },
    address: { type: String, default: '', trim: true },
    avatarUrl: { type: String, default: '', trim: true },
    logoUrl: { type: String, default: '', trim: true },
    brandInitials: { type: String, default: '', trim: true },
    resumeUrl: { type: String, default: '/api/public/resume', trim: true },
    resumeFileName: { type: String, default: '', trim: true },
    resumeOriginalName: { type: String, default: '', trim: true },
    copyrightText: { type: String, default: '', trim: true },

    // Hero dynamic controls
    availabilityEnabled: { type: Boolean, default: true },
    availabilityText: { type: String, default: 'Open to Opportunities', trim: true },
    typedRoles: { type: [String], default: DEFAULT_TYPED_ROLES },
    heroChips: { type: [String], default: DEFAULT_HERO_CHIPS },

    // Projects pagination control
    projectsPerPage: { type: Number, default: 3, min: 1, max: 24 },

    // Contact & Bottom CTA Banner controls
    contactIntro: {
      type: String,
      default: 'Looking for a Web Developer or want to collaborate on a React.js / MERN project? Reach out directly or send a message below.',
      trim: true,
    },
    ctaEyebrow: { type: String, default: '05 / Get In Touch', trim: true },
    ctaTitle: { type: String, default: "Let's build something meaningful.", trim: true },
    ctaSubtitle: {
      type: String,
      default: 'Open to internships, junior Web Developer roles, and exciting React.js / MERN projects.',
      trim: true,
    },
    ctaButtonText: { type: String, default: 'Say Hello', trim: true },

    // Unified social links (used identically in Hero & Footer)
    showEmailInSocials: { type: Boolean, default: true },
    socials: {
      github: { type: String, default: '', trim: true },
      linkedin: { type: String, default: '', trim: true },
      instagram: { type: String, default: '', trim: true },
      twitter: { type: String, default: '', trim: true },
      website: { type: String, default: '', trim: true },
    },

    // Public section visibility toggles managed from Admin Panel
    sections: {
      about: { type: Boolean, default: true },
      projects: { type: Boolean, default: true },
      experience: { type: Boolean, default: true },
      education: { type: Boolean, default: true },
      skills: { type: Boolean, default: true },
      cta: { type: Boolean, default: true },
    },
  },
  { timestamps: true },
);

module.exports = mongoose.model('Profile', profileSchema);
