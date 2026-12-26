import { motion } from 'framer-motion';
import { usePortfolio } from '../context/PortfolioContext.jsx';
import { getSocialLinks } from '../utils/socialLinks.js';
import BrandLogo from './BrandLogo.jsx';

export default function Footer() {
  const { profile } = usePortfolio();
  const links = getSocialLinks(profile);

  return (
    <footer className="border-t border-divider/60 bg-white pb-20 pt-9 transition-colors duration-300 dark:border-white/10 dark:bg-night md:pb-10">
      <div className="mx-auto flex max-w-[1152px] flex-col items-center justify-between gap-5 px-4 sm:px-8 md:flex-row md:pr-20 lg:px-14 lg:pr-20">
        <a
          href="#top"
          onClick={(e) => {
            e.preventDefault();
            window.scrollTo({ top: 0, behavior: 'smooth' });
          }}
          aria-label="Back to top"
          className="inline-flex items-center focus:outline-none"
        >
          <BrandLogo profile={profile} size="md" showWordmark />
        </a>

        {links.length > 0 && (
          <div className="flex flex-wrap items-center justify-center gap-4 text-dark/85 dark:text-slate-300 sm:gap-5">
            {links.map(({ key, href, label, Icon, external }) => (
              <motion.a
                key={key}
                href={href}
                target={external ? '_blank' : undefined}
                rel={external ? 'noreferrer' : undefined}
                aria-label={label}
                title={label}
                whileHover={{ y: -3, scale: 1.1 }}
                whileTap={{ scale: 0.92 }}
                className="flex h-10 w-10 items-center justify-center rounded-full border border-divider/70 bg-white text-[18px] shadow-sm transition-colors hover:border-primary hover:text-primary dark:border-white/15 dark:bg-surface dark:hover:border-primary"
              >
                <Icon />
              </motion.a>
            ))}
          </div>
        )}

        {profile?.copyrightText && (
          <p className="text-center text-[12.5px] leading-relaxed text-light dark:text-slate-400 md:text-right">
            {profile.copyrightText}
          </p>
        )}
      </div>
    </footer>
  );
}
