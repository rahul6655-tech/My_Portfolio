import { useEffect, useRef, useState } from 'react';
import { FaCheck, FaRegCopy } from 'react-icons/fa';

export default function CopyEmailButton({ email, compact = false, className = '' }) {
  const [copied, setCopied] = useState(false);
  const timerRef = useRef(null);

  useEffect(() => () => {
    if (timerRef.current) window.clearTimeout(timerRef.current);
  }, []);

  const cleanEmail = String(email || '').trim();
  if (!cleanEmail) return null;

  const handleCopy = async () => {
    let ok = false;
    try {
      if (navigator.clipboard && window.isSecureContext) {
        await navigator.clipboard.writeText(cleanEmail);
        ok = true;
      }
    } catch {
      ok = false;
    }

    if (!ok) {
      try {
        const temp = document.createElement('textarea');
        temp.value = cleanEmail;
        temp.setAttribute('readonly', '');
        temp.style.position = 'fixed';
        temp.style.left = '-9999px';
        document.body.appendChild(temp);
        temp.select();
        ok = document.execCommand('copy');
        document.body.removeChild(temp);
      } catch {
        ok = false;
      }
    }

    if (ok) {
      setCopied(true);
      if (timerRef.current) window.clearTimeout(timerRef.current);
      timerRef.current = window.setTimeout(() => setCopied(false), 2200);
    }
  };

  return (
    <button
      type="button"
      onClick={handleCopy}
      aria-label={copied ? 'Email copied to clipboard' : `Copy email address ${cleanEmail}`}
      aria-live="polite"
      title={copied ? 'Copied!' : 'Copy email'}
      className={`inline-flex max-w-full items-center gap-2 rounded-full border transition-all duration-200 active:scale-[0.97] ${
        compact ? 'px-2.5 py-1 text-[12px] font-semibold' : 'px-3.5 py-2 text-[13px] font-semibold'
      } ${
        copied
          ? 'border-emerald-500/40 bg-emerald-50 text-emerald-700 dark:border-emerald-400/40 dark:bg-emerald-500/15 dark:text-emerald-300'
          : 'border-divider/80 bg-white text-dark/85 shadow-sm hover:border-secondary hover:text-secondary dark:border-white/15 dark:bg-surface dark:text-slate-200 dark:hover:border-secondary'
      } ${className}`}
    >
      {copied ? (
        <>
          <FaCheck className="h-3 w-3 shrink-0" />
          <span>Copied</span>
        </>
      ) : (
        <>
          <FaRegCopy className="h-3 w-3 shrink-0 text-secondary" />
          <span className="truncate">{compact ? 'Copy' : cleanEmail}</span>
        </>
      )}
    </button>
  );
}
