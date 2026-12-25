import { FaGithub, FaInstagram, FaLinkedin } from 'react-icons/fa';
import { motion } from 'framer-motion';
import { usePortfolio } from '../context/PortfolioContext.jsx';

// Zero Admin or Blog links exposed in Footer.
export default function Footer() {
  const { profile } = usePortfolio();
  const socials = profile?.socials || {};

  const links = [
    socials.github ? { href: socials.github, label: 'GitHub', Icon: FaGithub } : null,
    socials.linkedin ? { href: socials.linkedin, label: 'LinkedIn', Icon: FaLinkedin } : null,
    socials.instagram ? { href: socials.instagram, label: 'Instagram', Icon: FaInstagram } : null,
  ].filter(Boolean);

  return (
    <footer className="border-t border-divider/60 bg-white py-10 transition-colors duration-300 dark:border-white/10 dark:bg-night">
      <div className="mx-auto flex max-w-[1152px] flex-col items-center justify-between gap-5 px-5 sm:flex-row sm:px-8 lg:px-14">
        <a
          href="#top"
          onClick={(e) => {
            e.preventDefault();
            window.scrollTo({ top: 0, behavior: 'smooth' });
          }}
          className="text-[18px] font-black text-dark dark:text-white"
        >
          {profile?.name || 'Rahul Patel'}
          <span className="text-primary">.</span>
        </a>

        <div className="flex items-center gap-6 text-dark dark:text-slate-300">
          {links.map(({ href, label, Icon }) => (
            <motion.a
              key={label}
              href={href}
              target="_blank"
              rel="noreferrer"
              aria-label={label}
              whileHover={{ y: -3, scale: 1.12 }}
              whileTap={{ scale: 0.92 }}
              className="text-[24px] transition-colors hover:text-primary"
            >
              <Icon />
            </motion.a>
          ))}
        </div>

        <p className="text-center text-[13px] text-light dark:text-slate-400">
          {profile?.copyrightText || 'Copyright ©2026 Rahul Patel. All rights reserved.'}
        </p>
      </div>
    </footer>
  );
}
