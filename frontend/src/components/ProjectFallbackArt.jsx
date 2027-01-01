import {
  FaCode,
  FaDatabase,
  FaLayerGroup,
  FaNewspaper,
  FaReceipt,
  FaServer,
  FaShieldAlt,
  FaShoppingBag,
} from 'react-icons/fa';

const PRESETS = [
  { match: /bill|invoice|pos|pay|finance/, Icon: FaReceipt, accent: 'text-secondary', label: 'Billing & Operations' },
  { match: /commerce|shop|store|cart|order|food/, Icon: FaShoppingBag, accent: 'text-primary', label: 'Commerce App' },
  { match: /news|blog|article|portal|media/, Icon: FaNewspaper, accent: 'text-secondary', label: 'Content Portal' },
  { match: /admin|auth|2fa|security|dashboard|crm/, Icon: FaShieldAlt, accent: 'text-primary', label: 'Admin & Auth Platform' },
  { match: /api|backend|server|node|express|rest/, Icon: FaServer, accent: 'text-secondary', label: 'Backend API Service' },
  { match: /mongo|sql|database|data|prisma/, Icon: FaDatabase, accent: 'text-secondary', label: 'Data System' },
  { match: /ui|design|figma|tailwind|frontend/, Icon: FaLayerGroup, accent: 'text-primary', label: 'Interface & UI' },
];

export default function ProjectFallbackArt({ project, className = '' }) {
  const haystack = `${project?.title || ''} ${project?.category || ''} ${project?.techStack || ''}`.toLowerCase();
  const preset = PRESETS.find((p) => p.match.test(haystack)) || {
    Icon: FaCode,
    accent: 'text-secondary',
    label: project?.category || 'Software Project',
  };
  const { Icon } = preset;

  // Unified flat brand surface (badge navy / night dark) — zero mismatched ad-hoc gradients
  return (
    <div
      className={`relative flex h-full w-full flex-col items-center justify-center overflow-hidden bg-badge p-4 text-center text-white dark:bg-night ${className}`}
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 opacity-15"
        style={{
          backgroundImage: 'radial-gradient(rgba(255,255,255,0.65) 1px, transparent 1px)',
          backgroundSize: '20px 20px',
        }}
      />
      <div className="relative z-10 flex h-12 w-12 items-center justify-center rounded-xl border border-white/15 bg-white/10">
        <Icon className={`h-5 w-5 ${preset.accent}`} />
      </div>
      <span className="relative z-10 mt-3 max-w-full truncate text-[11px] font-bold uppercase tracking-[0.14em] text-white/90">
        {preset.label}
      </span>
    </div>
  );
}
