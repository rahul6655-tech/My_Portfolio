const mongoose = require('mongoose');

const DEFAULT_TYPED_ROLES = [
  'Web Developer',
  'React.js Developer',
  'MERN Stack Developer',
  'Responsive UI Developer',
  'API Integration Developer',
];

const DEFAULT_HERO_CHIPS = ['React.js', 'Tailwind CSS', 'Node & MongoDB'];

const DEFAULT_HIGHLIGHTS_STRIP = [
  'Hands-on React.js internship experience',
  'Full-stack MERN portfolio with 2FA Admin CMS',
  'REST API integration & dynamic UI state',
  'Responsive mobile-first Tailwind & Bootstrap UIs',
];

const DEFAULT_ENGINEERING_PILLARS = [
  {
    title: 'Modular React Interfaces',
    description: 'Reusable component architecture with clean Hooks state management and accessible markup.',
    accent: 'teal',
  },
  {
    title: 'REST API & Data Integration',
    description: 'Connecting frontends smoothly to Express REST APIs with loading, empty, and error states.',
    accent: 'coral',
  },
  {
    title: 'Database & Schema Design',
    description: 'Structured MongoDB (Mongoose) and MySQL models built for clean CRUD and reliable queries.',
    accent: 'indigo',
  },
  {
    title: 'Responsive Cross-Device Polish',
    description: 'Fluid layouts tested across mobile, tablet, and desktop with crisp spacing and motion.',
    accent: 'emerald',
  },
];

const DEFAULT_SERVICES = [
  {
    title: 'Full-Stack Web Applications',
    tag: 'MERN Stack',
    target: 'Startups, dashboards & internal tools',
    description: 'End-to-end web apps combining interactive React frontends with Node.js, Express, and MongoDB APIs.',
    deliverables: ['React + Vite UI', 'REST API backend', 'Auth & validation', 'MongoDB integration'],
  },
  {
    title: 'RESTful API & Backend Services',
    tag: 'Backend',
    target: 'Data-driven apps & admin panels',
    description: 'Clean, validated Express endpoints with structured schemas, error handling, and secure session flows.',
    deliverables: ['CRUD endpoints', 'Yup validation', 'JWT / role auth', 'File upload handling'],
  },
  {
    title: 'Responsive Websites & Landing Pages',
    tag: 'Web Design',
    target: 'Portfolios, agencies & small businesses',
    description: 'Fast, modern marketing sites and portfolios tailored for clarity, SEO basics, and mobile usability.',
    deliverables: ['Mobile-first layout', 'Light & dark themes', 'Smooth animations', 'Contact form setup'],
  },
  {
    title: 'Frontend Engineering & UI Redesign',
    tag: 'React UI',
    target: 'Existing apps needing a fresh UI',
    description: 'Converting Figma mockups or legacy screens into maintainable React + Tailwind CSS components.',
    deliverables: ['Reusable components', 'Tailwind design tokens', 'Bug & UI fixes', 'Performance polish'],
  },
];

const DEFAULT_WORKFLOW_STEPS = [
  {
    title: 'Discovery & Planning',
    description: 'Clarify goals, user flows, key features, and project scope before writing code.',
    deliverable: 'Feature checklist',
  },
  {
    title: 'Interface & Structure',
    description: 'Plan responsive layouts, reusable components, and API data contracts.',
    deliverable: 'UI & schema plan',
  },
  {
    title: 'Development & Integration',
    description: 'Build clean React components, connect REST APIs, and wire database logic.',
    deliverable: 'Working full-stack app',
  },
  {
    title: 'Testing & Polish',
    description: 'Verify forms, edge cases, dark mode, and cross-device responsiveness.',
    deliverable: 'QA-checked build',
  },
  {
    title: 'Launch & Delivery',
    description: 'Deploy cleanly, verify production builds, and hand over readable source code.',
    deliverable: 'Live deployment',
  },
];

const pillarSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true },
    description: { type: String, default: '', trim: true },
    accent: { type: String, enum: ['teal', 'coral', 'indigo', 'emerald'], default: 'teal' },
  },
  { _id: false },
);

const serviceSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true },
    tag: { type: String, default: '', trim: true },
    target: { type: String, default: '', trim: true },
    description: { type: String, default: '', trim: true },
    deliverables: { type: [String], default: [] },
  },
  { _id: false },
);

const workflowStepSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true },
    description: { type: String, default: '', trim: true },
    deliverable: { type: String, default: '', trim: true },
  },
  { _id: false },
);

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
    highlightsStrip: { type: [String], default: DEFAULT_HIGHLIGHTS_STRIP },
    engineeringPillars: { type: [pillarSchema], default: DEFAULT_ENGINEERING_PILLARS },
    services: { type: [serviceSchema], default: DEFAULT_SERVICES },
    workflowSteps: { type: [workflowStepSchema], default: DEFAULT_WORKFLOW_STEPS },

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
      highlights: { type: Boolean, default: true },
      about: { type: Boolean, default: true },
      projects: { type: Boolean, default: true },
      experience: { type: Boolean, default: true },
      education: { type: Boolean, default: true },
      skills: { type: Boolean, default: true },
      services: { type: Boolean, default: true },
      workflow: { type: Boolean, default: true },
      cta: { type: Boolean, default: true },
    },
  },
  { timestamps: true },
);

const Profile = mongoose.model('Profile', profileSchema);
Profile.DEFAULTS = {
  highlightsStrip: DEFAULT_HIGHLIGHTS_STRIP,
  engineeringPillars: DEFAULT_ENGINEERING_PILLARS,
  services: DEFAULT_SERVICES,
  workflowSteps: DEFAULT_WORKFLOW_STEPS,
};

module.exports = Profile;
