const crypto = require('node:crypto');
const Admin = require('../models/Admin');
const { hashPassword } = require('./password');
const Profile = require('../models/Profile');
const Skill = require('../models/Skill');
const Project = require('../models/Project');
const Experience = require('../models/Experience');
const Education = require('../models/Education');

const INITIAL_PROFILE = {
  name: 'Rahul Patel',
  greeting: 'Hi, I am Rahul Patel,',
  role: 'Web Developer',
  bio: 'Computer Engineering student and aspiring Web Developer with hands-on experience in front-end development and responsive web design. Proficient in HTML, CSS, JavaScript, React.js, Bootstrap, Tailwind CSS, and Material UI, with knowledge of Node.js, MongoDB, MySQL, and API integration. Passionate about building responsive, user-friendly, and visually appealing web applications.',
  aboutHeadline: 'Building clean, responsive, and user-focused web applications with modern React and MERN stack fundamentals.',
  aboutText: 'Computer Engineering student and aspiring Web Developer with hands-on experience in front-end development and responsive web design. Proficient in HTML, CSS, JavaScript, React.js, Bootstrap, Tailwind CSS, and Material UI, with knowledge of Node.js, MongoDB, MySQL, and API integration. Passionate about building responsive, user-friendly, and visually appealing web applications.',
  phone: '7778816655',
  email: 'rahul27303@gmail.com',
  address: 'Chikhli Ghje Navsari, Gujarat – 396521',
  avatarUrl: '/images/rahul-photo.jpg',
  logoUrl: '',
  brandInitials: 'RP',
  resumeUrl: '/api/public/resume',
  copyrightText: 'Copyright ©2026 Rahul Patel. All rights reserved.',
  availabilityEnabled: true,
  availabilityText: 'Open to Opportunities',
  typedRoles: [
    'Web Developer',
    'React.js Developer',
    'MERN Stack Developer',
    'Responsive UI Developer',
    'API Integration Developer',
  ],
  heroChips: ['React.js', 'Tailwind CSS', 'Node & MongoDB'],
  highlightsStrip: Profile.DEFAULTS.highlightsStrip,
  engineeringPillars: Profile.DEFAULTS.engineeringPillars,
  services: Profile.DEFAULTS.services,
  workflowSteps: Profile.DEFAULTS.workflowSteps,
  projectsPerPage: 3,
  contactIntro:
    'Looking for a Web Developer or want to collaborate on a React.js / MERN project? Reach out directly or send a message below.',
  ctaEyebrow: '05 / Get In Touch',
  ctaTitle: "Let's build something meaningful.",
  ctaSubtitle: 'Open to internships, junior Web Developer roles, and exciting React.js / MERN projects.',
  ctaButtonText: 'Say Hello',
  showEmailInSocials: true,
  socials: {
    github: 'https://github.com',
    linkedin: 'https://linkedin.com',
    instagram: 'https://instagram.com',
    twitter: '',
    website: '',
  },
  sections: {
    highlights: true,
    about: true,
    projects: true,
    experience: true,
    education: true,
    skills: true,
    services: true,
    workflow: true,
    cta: true,
  },
};

const INITIAL_EXPERIENCES = [
  {
    role: 'React.js Intern',
    company: 'INFOLABZ IT SERVICES PVT. LTD',
    duration: '3 Weeks',
    period: 'July 2026',
    order: 1,
    highlights: [
      'Developed responsive web applications using React.js, JavaScript (ES6+), HTML, CSS, and Bootstrap.',
      'Built reusable React components using component-based architecture for maintainable and scalable UI development.',
      'Integrated REST APIs to fetch and display dynamic data within React applications.',
      'Implemented React Hooks (useState, useEffect) for state management, API handling, and dynamic UI updates.',
      'Developed API-driven features and handled user interactions, forms, conditional rendering, and application workflows.',
      'Used Git and GitHub for version control, code management, and collaborative development.',
      'Debugged and tested applications to resolve UI, functionality, and API integration issues, following modern frontend development practices.',
    ],
  },
];

const INITIAL_EDUCATION = [
  {
    degree: 'Bachelor of Engineering (B.E.) – Computer Engineering',
    institution: 'Prime Institute of Engineering and Technology',
    yearOrStatus: 'Currently Pursuing (7th Semester)',
    order: 1,
  },
  {
    degree: 'Diploma in Computer Engineering',
    institution: 'Government Polytechnic College, Waghai',
    yearOrStatus: '2024',
    order: 2,
  }
];

const INITIAL_SKILLS = [
  // Technical Expertise from resume
  { name: 'HTML & CSS', category: 'Frontend', level: 92, icon: 'FaHtml5', description: 'Semantic HTML5 markup and modern responsive CSS3 layouts.', order: 1 },
  { name: 'JavaScript', category: 'Frontend', level: 88, icon: 'SiJavascript', description: 'ES6+ features, async/await, DOM workflows, and API handling.', order: 2 },
  { name: 'React.js', category: 'Frontend', level: 90, icon: 'FaReact', description: 'Reusable components, Hooks (useState, useEffect), and dynamic UIs.', order: 3 },
  { name: 'Bootstrap', category: 'Frontend', level: 86, icon: 'FaBootstrap', description: 'Rapid mobile-first responsive grids and component styling.', order: 4 },
  { name: 'Tailwind CSS', category: 'Frontend', level: 91, icon: 'SiTailwindcss', description: 'Utility-first custom design tokens and clean modern interfaces.', order: 5 },
  { name: 'Material UI', category: 'Frontend', level: 82, icon: 'FaLayerGroup', description: 'Accessible prebuilt React UI components and theming.', order: 6 },
  { name: 'Responsive Web Design', category: 'Frontend', level: 92, icon: 'FaMobileAlt', description: 'Consistent UX across desktop, tablet, and mobile viewports.', order: 7 },
  { name: 'Front-End Development', category: 'Frontend', level: 90, icon: 'FaCode', description: 'Interactive forms, conditional rendering, and clean UI architecture.', order: 8 },
  { name: 'API Integration', category: 'Backend', level: 85, icon: 'FaServer', description: 'REST API fetching, error handling, and dynamic state updates.', order: 9 },
  { name: 'Node.js', category: 'Backend', level: 80, icon: 'FaNodeJs', description: 'Express APIs, middleware, routing, and server-side validation.', order: 10 },
  { name: 'MongoDB', category: 'Database', level: 80, icon: 'SiMongodb', description: 'Document modeling, CRUD queries, and Mongoose schemas.', order: 11 },
  { name: 'MySQL', category: 'Database', level: 78, icon: 'FaDatabase', description: 'Relational tables, SQL queries, and structured data storage.', order: 12 },
  { name: 'C & C++', category: 'Languages', level: 80, icon: 'SiCplusplus', description: 'Core programming fundamentals, logic, and data structures.', order: 13 },
  // Soft Skills from resume
  { name: 'Teamwork', category: 'Soft Skills', level: 92, icon: 'FaUsers', description: 'Strong collaborator using Git/GitHub and agile team workflows.', order: 14 },
  { name: 'Leadership', category: 'Soft Skills', level: 86, icon: 'FaStar', description: 'Guiding group tasks clearly and taking initiative on features.', order: 15 },
  { name: 'Time Management', category: 'Soft Skills', level: 88, icon: 'FaClock', description: 'Organizing academic, internship, and project deadlines smoothly.', order: 16 },
  { name: 'Quick Learning', category: 'Soft Skills', level: 94, icon: 'FaBolt', description: 'Fast at picking up new frameworks, tools, and best practices.', order: 17 },
];

const INITIAL_PROJECTS = [
  {
    title: 'Smart Billing System',
    headline: 'Smart Billing System — Responsive React Billing App',
    year: '2026',
    category: 'React.js, Web App',
    detailCategory: 'React.js, HTML, CSS, JavaScript',
    techStack: 'React.js, HTML, CSS, JavaScript',
    architectureFlow: 'React.js Components → Local Billing State Engine → Responsive UI',
    summary: 'Developed a responsive Smart Billing System using React.js to simplify and manage day-to-day billing operations with dynamic subtotal, total, and product-wise calculations.',
    thumbnailUrl: '/images/smart-billing.jpg',
    featured: true,
    order: 1,
    highlights: [
      'Developed a responsive Smart Billing System using React.js to simplify and manage day-to-day billing operations.',
      'Designed an intuitive and user-friendly interface for managing products, quantities, pricing, and billing details.',
      'Implemented dynamic bill calculations, including subtotal, total amount, and product-wise billing information using React.js.',
      'Created reusable React components to maintain a structured and scalable frontend architecture.',
      'Optimized the interface for multiple screen sizes, ensuring a smooth and consistent user experience.',
    ],
    contentBlocks: [
      {
        heading: 'Overview & Goal',
        subheading: 'Simplifying Day-to-Day Billing',
        body: 'Built a responsive Smart Billing System in React.js focused on fast product entry, live quantity updates, and instant calculation of subtotals and grand totals without page reloads.',
        imageUrl: '/images/smart-billing.jpg',
      },
      {
        heading: 'Component Architecture',
        subheading: 'Reusable & Responsive UI',
        body: 'Structured the app into clean, maintainable React components for product management, billing rows, and summary totals — optimized smoothly for desktop, tablet, and mobile screens.',
        imageUrl: '/images/components.jpg',
      },
    ],
    liveUrl: '',
    repoUrl: '',
  },
  {
    title: 'Smart News Portal',
    headline: 'Smart News Portal — Modern Responsive News Reader',
    year: '2026',
    category: 'React.js, UI Design',
    detailCategory: 'React.js, HTML, CSS, JavaScript',
    techStack: 'React.js, HTML, CSS, JavaScript',
    architectureFlow: 'Category Filters → React.js News Feed → Article Reader View',
    summary: 'Developed a responsive Smart News Portal using React.js for browsing and reading news with category filters, headline cards, and dynamic interactive frontend features.',
    thumbnailUrl: '/images/smart-news.jpg',
    featured: true,
    order: 2,
    highlights: [
      'Developed a responsive Smart News Portal using React.js to provide an engaging platform for browsing and reading news.',
      'Designed a modern and user-friendly interface with sections for news categories, headlines, and articles.',
      'Implemented reusable React components for news cards, navigation, categories, and content sections.',
      'Created dynamic and interactive frontend features using React.js and JavaScript.',
      'Optimized the website for desktop, tablet, and mobile devices to provide a consistent user experience.',
    ],
    contentBlocks: [
      {
        heading: 'Modern Reading Experience',
        subheading: 'Categories, Headlines & Articles',
        body: 'Designed clean editorial news sections with category navigation, prominent headline cards, and balanced spacing across desktop, tablet, and mobile viewports.',
        imageUrl: '/images/smart-news.jpg',
      },
    ],
    liveUrl: '',
    repoUrl: '',
  },
  {
    title: 'MERN Portfolio & 2FA Admin',
    headline: 'Full-Stack Portfolio Platform with 2FA Admin Console',
    year: '2026',
    category: 'MERN Stack, Tailwind',
    detailCategory: 'React.js, Node.js, Express, MongoDB, Tailwind CSS',
    techStack: 'React.js, Tailwind CSS, Node.js, Express, MongoDB, Formik, Yup',
    architectureFlow: 'React + Vite UI → Express.js REST API (JWT + 2FA) → MongoDB (Mongoose)',
    summary: 'Full-stack personal portfolio inspired by Figma UI with Framer Motion animations, Formik + Yup validation, Toastify alerts, and a hidden MongoDB-powered Admin panel secured by TOTP 2FA.',
    thumbnailUrl: '/images/dashboard.jpg',
    featured: true,
    order: 3,
    highlights: [
      'Separate frontend (React + Vite + Tailwind CSS) and backend (express-generator + Node.js + MongoDB + nodemon).',
      'Client and server validation powered by Formik and Yup with React Toastify notifications.',
      'Hidden private /admin dashboard protected by bcrypt password hashing and RFC 6238 TOTP 2FA.',
    ],
    contentBlocks: [
      {
        heading: 'Two-Factor Admin Architecture',
        subheading: 'Private Content Management',
        body: 'Only the authenticated administrator can manage projects, skills, experience, education, blog posts, profile details, and contact inbox messages.',
        imageUrl: '/images/dashboard.jpg',
      },
    ],
    liveUrl: '',
    repoUrl: '',
  },
];

async function seedDatabaseIfNeeded() {
  const adminEmail = (process.env.ADMIN_EMAIL || 'rahul27303@gmail.com').trim().toLowerCase();
  const adminCount = await Admin.countDocuments();
  if (adminCount === 0) {
    const adminPassword = process.env.ADMIN_PASSWORD || crypto.randomBytes(12).toString('base64url');
    const passwordHash = await hashPassword(adminPassword);
    await Admin.create({
      email: adminEmail,
      passwordHash,
      role: 'super_admin',
      twoFactorEnabled: true,
    });
    if (!process.env.ADMIN_PASSWORD) {
      console.warn(`[bootstrap] Temporary password generated for ${adminEmail}. Set ADMIN_PASSWORD in .env.`);
    } else {
      console.log(`[seed] Created Admin account for ${adminEmail} (Argon2id hashed)`);
    }
  } else {
    // Ensure existing primary admin accounts have a valid RBAC role
    await Admin.collection.updateMany(
      { $or: [{ role: { $exists: false } }, { role: null }] },
      { $set: { role: 'super_admin' } },
    );
  }

  if ((await Profile.countDocuments()) === 0) {
    await Profile.create(INITIAL_PROFILE);
    console.log('[seed] Seeded Rahul Patel profile.');
  } else {
    // Check raw MongoDB document (not Mongoose hydrated defaults) so missing fields persist cleanly
    const rawProfile = await Profile.collection.findOne({}, { sort: { createdAt: 1 } });
    if (rawProfile) {
      const updates = {};
      const backfillFields = [
        'logoUrl',
        'brandInitials',
        'availabilityEnabled',
        'availabilityText',
        'typedRoles',
        'heroChips',
        'highlightsStrip',
        'engineeringPillars',
        'services',
        'workflowSteps',
        'projectsPerPage',
        'contactIntro',
        'ctaEyebrow',
        'ctaTitle',
        'ctaSubtitle',
        'ctaButtonText',
        'showEmailInSocials',
      ];
      for (const field of backfillFields) {
        if (rawProfile[field] === undefined || rawProfile[field] === null) {
          updates[field] = INITIAL_PROFILE[field];
        }
      }
      if (!rawProfile.sections) {
        updates.sections = INITIAL_PROFILE.sections;
      } else {
        for (const secKey of ['highlights', 'services', 'workflow']) {
          if (rawProfile.sections[secKey] === undefined) {
            updates[`sections.${secKey}`] = true;
          }
        }
      }
      if (rawProfile.socials && (rawProfile.socials.twitter === undefined || rawProfile.socials.website === undefined)) {
        updates['socials.twitter'] = rawProfile.socials.twitter || '';
        updates['socials.website'] = rawProfile.socials.website || '';
      }
      if (Object.keys(updates).length > 0) {
        await Profile.collection.updateOne({ _id: rawProfile._id }, { $set: updates });
        console.log('[seed] Backfilled new dynamic profile settings:', Object.keys(updates).join(', '));
      }
    }
  }

  if ((await Experience.countDocuments()) === 0) {
    await Experience.insertMany(INITIAL_EXPERIENCES);
    console.log('[seed] Seeded work experience.');
  }

  if ((await Education.countDocuments()) === 0) {
    await Education.insertMany(INITIAL_EDUCATION);
    console.log('[seed] Seeded education.');
  }

  if ((await Skill.countDocuments()) === 0) {
    await Skill.insertMany(INITIAL_SKILLS);
    console.log('[seed] Seeded skills & soft skills.');
  }

  if ((await Project.countDocuments()) === 0) {
    await Project.insertMany(INITIAL_PROJECTS);
    console.log('[seed] Seeded projects.');
  }
}

if (require.main === module) {
  require('dotenv').config();
  const connectDB = require('../config/db');
  connectDB()
    .then(() => seedDatabaseIfNeeded())
    .then(() => {
      console.log('[seed] Completed.');
      process.exit(0);
    })
    .catch((err) => {
      console.error('[seed error]', err);
      process.exit(1);
    });
}

module.exports = { seedDatabaseIfNeeded };
