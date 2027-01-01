export const DEFAULT_HIGHLIGHTS_STRIP = [
  'Hands-on React.js internship experience',
  'Full-stack MERN portfolio with 2FA Admin CMS',
  'REST API integration & dynamic UI state',
  'Responsive mobile-first Tailwind & Bootstrap UIs',
];

export const DEFAULT_ENGINEERING_PILLARS = [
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

export const DEFAULT_SERVICES = [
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

export const DEFAULT_WORKFLOW_STEPS = [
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

export function resolveProfileArray(value, fallback) {
  return Array.isArray(value) ? value : fallback;
}
