import { useId } from 'react';

const SIZE_PRESETS = {
  xs: { mark: 'h-6 w-6', text: 'text-[14px]', sub: 'text-[9px]' },
  sm: { mark: 'h-8 w-8', text: 'text-[16px]', sub: 'text-[9.5px]' },
  md: { mark: 'h-10 w-10', text: 'text-[19px]', sub: 'text-[10px]' },
  lg: { mark: 'h-12 w-12', text: 'text-[22px]', sub: 'text-[11px]' },
  xl: { mark: 'h-24 w-24 sm:h-28 sm:w-28', text: 'text-[28px]', sub: 'text-[11px]' },
};

export function deriveBrandInitials(profile) {
  const custom = String(profile?.brandInitials || '')
    .trim()
    .toUpperCase()
    .slice(0, 3);
  if (custom) return custom;
  const parts = String(profile?.name || '')
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  if (parts.length === 0) return 'RP';
  return parts
    .map((w) => w[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();
}

/**
 * Custom transparent SVG monogram mark (zero opaque box background across
 * light, dark, and gradient surfaces). Automatically renders an uploaded custom
 * logo image when configured in Admin -> Site & Profile Settings.
 */
export default function BrandLogo({
  profile = null,
  size = 'md',
  tone = 'auto', // 'auto' | 'light' | 'dark'
  showWordmark = false,
  wordmarkText = '',
  subtitle = '',
  className = '',
}) {
  const rawUid = useId();
  const uid = rawUid.replace(/[^a-zA-Z0-9]/g, '');
  const preset = SIZE_PRESETS[size] || SIZE_PRESETS.md;
  const initials = deriveBrandInitials(profile);
  const logoUrl = String(profile?.logoUrl || '').trim();
  const isCustomRp = initials === 'RP';

  const displayName =
    wordmarkText ||
    (String(profile?.name || '').trim()
      ? String(profile.name).trim().split(/\s+/)[0]
      : '');

  const primaryFillClass =
    tone === 'light'
      ? 'fill-white'
      : tone === 'dark'
        ? 'fill-[#1A2138]'
        : 'fill-[#1A2138] dark:fill-white';

  const wordmarkClass =
    tone === 'light'
      ? 'text-white'
      : tone === 'dark'
        ? 'text-[#1A2138]'
        : 'text-dark dark:text-white';

  const subtitleClass =
    tone === 'light'
      ? 'text-white/75'
      : tone === 'dark'
        ? 'text-slate-500'
        : 'text-light dark:text-slate-400';

  const accentDotClass =
    tone === 'light' ? 'text-[#67E8F9]' : 'text-primary';

  return (
    <span className={`group inline-flex shrink-0 items-center gap-2.5 ${className}`}>
      {logoUrl ? (
        <span
          className={`relative inline-flex ${preset.mark} shrink-0 items-center justify-center overflow-hidden rounded-lg transition-transform duration-300 group-hover:-translate-y-0.5`}
        >
          <img
            src={logoUrl}
            alt={displayName || 'Brand logo'}
            className="h-full w-full object-contain"
          />
        </span>
      ) : (
        <span
          className={`relative inline-flex ${preset.mark} shrink-0 items-center justify-center transition-transform duration-300 group-hover:-translate-y-0.5 group-hover:scale-[1.04]`}
        >
          <svg
            viewBox="0 0 64 56"
            className="h-full w-full"
            fill="none"
            aria-hidden="true"
          >
            <defs>
              <linearGradient id={`rp-accent-${uid}`} x1="30" y1="8" x2="58" y2="48" gradientUnits="userSpaceOnUse">
                <stop offset="0%" stopColor="#00A8CC" />
                <stop offset="55%" stopColor="#5C7CFA" />
                <stop offset="100%" stopColor="#FF6464" />
              </linearGradient>
              <linearGradient id={`rp-swoosh-${uid}`} x1="4" y1="42" x2="60" y2="10" gradientUnits="userSpaceOnUse">
                <stop offset="0%" stopColor={tone === 'light' ? '#FFFFFF' : '#00A8CC'} />
                <stop offset="48%" stopColor={tone === 'light' ? '#67E8F9' : '#00A8CC'} />
                <stop offset="100%" stopColor="#FF6464" />
              </linearGradient>
            </defs>

            {isCustomRp ? (
              <>
                {/* Balanced solid R matching P stroke weight (5.6px vertical stems) */}
                <path
                  d="M7 10H22.2C29.1 10 33.4 13.7 33.4 19.7C33.4 24.4 30.8 27.7 26.3 29.1L33.9 46H27.4L20.6 30.4H12.6V46H7V10ZM12.6 25.4H21.6C25.5 25.4 27.6 23.4 27.6 19.8C27.6 16.4 25.5 14.9 21.6 14.9H12.6V25.4Z"
                  className={primaryFillClass}
                />

                {/* Interlocking P with balanced 5.6px stem & gradient accent */}
                <path
                  d="M36 10H45.4C52.4 10 56.8 14.2 56.8 20.6C56.8 27 52.4 31.2 45.4 31.2H41.6V46H36V10ZM41.6 26.2H44.9C48.8 26.2 50.9 24.2 50.9 20.6C50.9 17 48.8 14.9 44.9 14.9H41.6V26.2Z"
                  fill={`url(#rp-accent-${uid})`}
                />

                {/* Clean transparent tapered crescent swoosh (no muddy cutout box) */}
                <path
                  d="M3.5 40.4C17.2 34.4 31.8 26.6 47.4 14.3C51.6 11 56 8.6 60.2 7.5C56 11.7 50.6 16.7 43.9 21.8C29.8 32.5 15.8 38.8 3.5 40.4Z"
                  fill={`url(#rp-swoosh-${uid})`}
                />

                {/* Minimal signature coral diamond spark */}
                <path
                  d="M54.8 41.2L56.7 43.1L54.8 45L52.9 43.1L54.8 41.2Z"
                  fill="#FF6464"
                />
              </>
            ) : (
              <>
                <rect
                  x="4"
                  y="4"
                  width="56"
                  height="48"
                  rx="14"
                  fill={`url(#rp-accent-${uid})`}
                  fillOpacity="0.14"
                  stroke={`url(#rp-accent-${uid})`}
                  strokeWidth="2.5"
                />
                <text
                  x="32"
                  y="35"
                  textAnchor="middle"
                  className={primaryFillClass}
                  fontSize="24"
                  fontWeight="900"
                  letterSpacing="-1"
                  fontFamily="Heebo, sans-serif"
                >
                  {initials}
                </text>
                <path
                  d="M8 43C20 38 35 30 56 12"
                  stroke={`url(#rp-swoosh-${uid})`}
                  strokeWidth="2.6"
                  strokeLinecap="round"
                />
              </>
            )}
          </svg>
        </span>
      )}

      {showWordmark && displayName && (
        <span className="flex flex-col leading-none">
          <span className={`${preset.text} font-black tracking-tight transition-colors group-hover:text-primary ${wordmarkClass}`}>
            {displayName}
            {!subtitle && <span className={accentDotClass}>.</span>}
          </span>
          {subtitle && (
            <span className={`${preset.sub} mt-0.5 font-semibold uppercase tracking-[0.18em] ${subtitleClass}`}>
              {subtitle}
            </span>
          )}
        </span>
      )}
    </span>
  );
}
