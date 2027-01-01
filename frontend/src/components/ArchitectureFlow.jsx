import { FaArrowRight } from 'react-icons/fa';

export default function ArchitectureFlow({ flow, compact = false }) {
  const steps = String(flow || '')
    .split(/\s*(?:→|->|\|)\s*/)
    .map((part) => part.trim())
    .filter(Boolean);

  if (steps.length === 0) return null;

  return (
    <div
      className={`rounded-xl border border-secondary/30 bg-tint/60 dark:border-secondary/25 dark:bg-surfaceAlt/80 ${
        compact ? 'p-3.5' : 'p-4 sm:p-5'
      }`}
    >
      <p className="text-[10.5px] font-bold uppercase tracking-[0.18em] text-secondary">
        Architecture Flow
      </p>
      <div className="mt-2.5 flex flex-wrap items-center gap-2">
        {steps.map((step, idx) => (
          <div key={`${step}-${idx}`} className="flex items-center gap-2">
            <span className="rounded-lg border border-divider/80 bg-white px-2.5 py-1.5 font-mono text-[11.5px] font-semibold text-dark shadow-sm dark:border-white/10 dark:bg-surface dark:text-slate-100 sm:text-[12px]">
              {step}
            </span>
            {idx < steps.length - 1 && (
              <FaArrowRight className="h-3 w-3 shrink-0 text-secondary" aria-hidden="true" />
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
