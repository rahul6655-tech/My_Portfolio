import { useEffect, useMemo, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { FaBars, FaDownload, FaMoon, FaSun, FaTimes } from 'react-icons/fa';
import { usePortfolio } from '../context/PortfolioContext.jsx';
import { useTheme } from '../context/ThemeContext.jsx';
import BrandLogo from './BrandLogo.jsx';

export default function Navbar() {
  const [menuOpen, setMenuOpen] = useState(false);
  const [activeSection, setActiveSection] = useState('');
  const [scrolled, setScrolled] = useState(false);
  const location = useLocation();
  const navigate = useNavigate();
  const { profile } = usePortfolio();
  const { isDark, toggleTheme } = useTheme();

  const sections = profile?.sections || {};
  const resumeHref = profile?.resumeUrl || '/api/public/resume';

  const navItems = useMemo(
    () =>
      [
        sections.about !== false ? { id: 'about', label: 'About', hash: 'about' } : null,
        sections.projects !== false ? { id: 'works', label: 'Works', to: '/works' } : null,
        sections.experience !== false || sections.education !== false
          ? { id: 'experience', label: 'Experience', hash: 'experience' }
          : null,
        sections.skills !== false ? { id: 'skills', label: 'Skills', hash: 'skills' } : null,
        { id: 'contact', label: 'Contact', to: '/contact' },
      ].filter(Boolean),
    [sections.about, sections.projects, sections.experience, sections.education, sections.skills],
  );

  useEffect(() => {
    const onScroll = () => {
      setScrolled(window.scrollY > 18);
      if (location.pathname !== '/') {
        setActiveSection('');
        return;
      }
      const sectionIds = ['about', 'works-preview', 'experience', 'skills', 'services', 'workflow'];
      let current = '';
      for (const sid of sectionIds) {
        const el = document.getElementById(sid);
        if (el) {
          const rect = el.getBoundingClientRect();
          if (rect.top <= 160) {
            if (sid === 'works-preview') current = 'works';
            else if (sid === 'services' || sid === 'workflow') current = 'skills';
            else current = sid;
          }
        }
      }
      setActiveSection(current);
    };

    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();
    return () => window.removeEventListener('scroll', onScroll);
  }, [location.pathname]);

  const handleNavClick = (item) => {
    setMenuOpen(false);
    if (item.hash) {
      if (location.pathname === '/') {
        const el = document.getElementById(item.hash);
        if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
      } else {
        navigate('/');
        window.setTimeout(() => {
          const el = document.getElementById(item.hash);
          if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }, 280);
      }
    } else if (item.to) {
      navigate(item.to);
    }
  };

  const isItemActive = (item) => {
    if (item.to === '/works') return location.pathname.startsWith('/works') || activeSection === 'works';
    if (item.to === '/contact') return location.pathname === '/contact';
    return location.pathname === '/' && activeSection === item.hash;
  };

  return (
    <header
      className={`sticky top-0 z-40 transition-[background-color,border-color,box-shadow,backdrop-filter] duration-200 ${
        scrolled
          ? 'border-b border-divider/70 bg-white/80 shadow-[0_6px_24px_-12px_rgba(33,36,61,0.14)] backdrop-blur-lg dark:border-white/10 dark:bg-night/80'
          : 'bg-white/95 backdrop-blur-sm dark:bg-night/95'
      }`}
    >
      <div className="mx-auto flex h-[72px] max-w-[1152px] items-center justify-between gap-3 px-4 sm:px-8 lg:px-14">
        <Link
          to="/"
          onClick={() => {
            setMenuOpen(false);
            window.scrollTo({ top: 0, behavior: 'smooth' });
          }}
          className="inline-flex min-w-0 shrink-0 items-center rounded-lg focus:outline-none focus-visible:ring-2 focus-visible:ring-secondary focus-visible:ring-offset-2"
          aria-label="Home"
        >
          <BrandLogo profile={profile} size="md" />
        </Link>

        {/* Centered Frosted-Glass Pill Nav */}
        <nav
          aria-label="Primary"
          className="hidden items-center gap-0.5 rounded-full border border-divider/70 bg-tint/70 p-1 shadow-[inset_0_1px_0_rgba(255,255,255,0.6)] backdrop-blur-md dark:border-white/10 dark:bg-surface/85 md:flex lg:gap-1"
        >
          {navItems.map((item) => {
            const active = isItemActive(item);
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleNavClick(item)}
                className={`relative isolate whitespace-nowrap rounded-full px-3 py-1.5 text-[13.5px] font-medium transition-colors lg:px-4 lg:text-[14.5px] ${
                  active
                    ? 'text-primary'
                    : 'text-dark/85 hover:text-primary dark:text-slate-200 dark:hover:text-primary'
                }`}
              >
                {active && (
                  <motion.span
                    layoutId="nav-active-pill"
                    className="absolute inset-0 z-0 rounded-full bg-white shadow-sm dark:bg-surfaceAlt"
                    transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                  />
                )}
                <span className="relative z-10">{item.label}</span>
              </button>
            );
          })}
        </nav>

        {/* Desktop Right Actions */}
        <div className="hidden shrink-0 items-center gap-2 md:flex">
          <a
            href={resumeHref}
            download
            className="inline-flex h-9 items-center gap-1.5 whitespace-nowrap rounded-full border border-divider/80 bg-white px-3 text-[13px] font-semibold text-dark shadow-sm transition hover:border-secondary hover:text-secondary dark:border-white/15 dark:bg-surface dark:text-slate-100 dark:hover:border-secondary lg:h-10 lg:px-4 lg:text-[13.5px]"
          >
            <FaDownload className="h-3 w-3 text-secondary" />
            <span>Resume</span>
          </a>

          <motion.button
            type="button"
            onClick={toggleTheme}
            whileTap={{ scale: 0.88 }}
            whileHover={{ scale: 1.06 }}
            aria-label={isDark ? 'Switch to light theme' : 'Switch to dark theme'}
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-divider/80 bg-tint/60 text-dark transition hover:border-secondary hover:text-secondary dark:border-white/15 dark:bg-surfaceAlt dark:text-amber-300 dark:hover:border-amber-300/60 lg:h-10 lg:w-10"
          >
            <AnimatePresence mode="wait" initial={false}>
              <motion.span
                key={isDark ? 'sun' : 'moon'}
                initial={{ rotate: -60, opacity: 0, scale: 0.6 }}
                animate={{ rotate: 0, opacity: 1, scale: 1 }}
                exit={{ rotate: 60, opacity: 0, scale: 0.6 }}
                transition={{ duration: 0.2 }}
              >
                {isDark ? <FaSun className="h-4 w-4" /> : <FaMoon className="h-4 w-4" />}
              </motion.span>
            </AnimatePresence>
          </motion.button>
        </div>

        {/* Mobile Controls */}
        <div className="flex shrink-0 items-center gap-2 md:hidden">
          <button
            type="button"
            onClick={toggleTheme}
            aria-label={isDark ? 'Switch to light theme' : 'Switch to dark theme'}
            className="flex h-10 w-10 items-center justify-center rounded-full border border-divider/80 bg-tint/60 text-dark dark:border-white/15 dark:bg-surfaceAlt dark:text-amber-300"
          >
            {isDark ? <FaSun className="h-4 w-4" /> : <FaMoon className="h-4 w-4" />}
          </button>
          <button
            type="button"
            onClick={() => setMenuOpen((prev) => !prev)}
            className="inline-flex h-10 w-10 items-center justify-center rounded-lg text-dark transition hover:bg-tint dark:text-white dark:hover:bg-surfaceAlt"
            aria-label={menuOpen ? 'Close navigation menu' : 'Open navigation menu'}
            aria-expanded={menuOpen}
          >
            {menuOpen ? <FaTimes className="h-5 w-5" /> : <FaBars className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {/* Animated Mobile Drawer — scrollable on short landscape phones */}
      <AnimatePresence>
        {menuOpen && (
          <motion.nav
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            transition={{ duration: 0.24, ease: 'easeOut' }}
            className="max-h-[calc(100dvh-72px)] overflow-y-auto border-t border-divider/60 bg-white/95 backdrop-blur-md dark:border-white/10 dark:bg-surface/95 md:hidden"
            aria-label="Mobile"
          >
            <div className="flex flex-col space-y-1 px-5 py-4">
              <button
                type="button"
                onClick={() => {
                  setMenuOpen(false);
                  navigate('/');
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }}
                className={`rounded-lg px-3 py-2.5 text-left text-[16px] font-medium transition ${
                  location.pathname === '/' && !activeSection
                    ? 'bg-tint text-primary dark:bg-white/10'
                    : 'text-dark hover:bg-tint/60 dark:text-slate-100 dark:hover:bg-white/5'
                }`}
              >
                Home
              </button>
              {navItems.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleNavClick(item)}
                  className={`rounded-lg px-3 py-2.5 text-left text-[16px] font-medium transition ${
                    isItemActive(item)
                      ? 'bg-tint text-primary dark:bg-white/10'
                      : 'text-dark hover:bg-tint/60 dark:text-slate-100 dark:hover:bg-white/5'
                  }`}
                >
                  {item.label}
                </button>
              ))}
              <div className="pt-2">
                <a
                  href={resumeHref}
                  download
                  onClick={() => setMenuOpen(false)}
                  className="btn-outline w-full justify-center rounded-xl py-2.5 text-[15px]"
                >
                  <FaDownload className="h-3.5 w-3.5 text-secondary" />
                  <span>Download Resume</span>
                </a>
              </div>
            </div>
          </motion.nav>
        )}
      </AnimatePresence>
    </header>
  );
}
