import { useEffect, useMemo, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { HiOutlineMenuAlt3, HiOutlineMoon, HiOutlineSun, HiOutlineX } from 'react-icons/hi';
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
      const sectionIds = ['about', 'works-preview', 'experience', 'skills'];
      let current = '';
      for (const sid of sectionIds) {
        const el = document.getElementById(sid);
        if (el) {
          const rect = el.getBoundingClientRect();
          if (rect.top <= 160) {
            current = sid === 'works-preview' ? 'works' : sid;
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
      className={`sticky top-0 z-40 transition-[background-color,border-color,box-shadow] duration-200 ${
        scrolled
          ? 'border-b border-divider/80 bg-white/[0.98] shadow-[0_2px_12px_rgba(33,36,61,0.06)] dark:border-white/10 dark:bg-night/[0.98]'
          : 'bg-white dark:bg-night'
      }`}
    >
      <div className="mx-auto flex h-[72px] max-w-[1152px] items-center justify-between gap-3 px-4 sm:px-8 lg:px-14">
        <Link
          to="/"
          onClick={() => {
            setMenuOpen(false);
            window.scrollTo({ top: 0, behavior: 'smooth' });
          }}
          className="inline-flex min-w-0 items-center focus:outline-none focus-visible:ring-2 focus-visible:ring-secondary focus-visible:ring-offset-2 rounded-lg"
          aria-label="Home"
        >
          <BrandLogo profile={profile} size="md" />
        </Link>

        {/* Desktop Nav */}
        <nav className="hidden items-center gap-6 md:flex" aria-label="Primary">
          {navItems.map((item) => {
            const active = isItemActive(item);
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleNavClick(item)}
                className={`relative py-1 text-[16px] font-medium transition-colors ${
                  active
                    ? 'text-primary'
                    : 'text-dark hover:text-primary dark:text-slate-200 dark:hover:text-primary'
                }`}
              >
                {item.label}
                {active && (
                  <motion.span
                    layoutId="nav-active-underline"
                    className="absolute inset-x-0 -bottom-0.5 h-[2px] rounded-full bg-primary"
                    transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                  />
                )}
              </button>
            );
          })}

          {/* Dark / Light Mode Toggle */}
          <motion.button
            type="button"
            onClick={toggleTheme}
            whileTap={{ scale: 0.88 }}
            whileHover={{ scale: 1.08 }}
            aria-label={isDark ? 'Switch to light theme' : 'Switch to dark theme'}
            className="ml-2 flex h-10 w-10 items-center justify-center rounded-full border border-divider/80 bg-tint/60 text-dark transition hover:border-secondary hover:text-secondary dark:border-white/15 dark:bg-surfaceAlt dark:text-amber-300 dark:hover:border-amber-300/60"
          >
            <AnimatePresence mode="wait" initial={false}>
              <motion.span
                key={isDark ? 'sun' : 'moon'}
                initial={{ rotate: -60, opacity: 0, scale: 0.6 }}
                animate={{ rotate: 0, opacity: 1, scale: 1 }}
                exit={{ rotate: 60, opacity: 0, scale: 0.6 }}
                transition={{ duration: 0.2 }}
              >
                {isDark ? <HiOutlineSun className="h-5 w-5" /> : <HiOutlineMoon className="h-5 w-5" />}
              </motion.span>
            </AnimatePresence>
          </motion.button>
        </nav>

        {/* Mobile Controls */}
        <div className="flex shrink-0 items-center gap-2 md:hidden">
          <button
            type="button"
            onClick={toggleTheme}
            aria-label={isDark ? 'Switch to light theme' : 'Switch to dark theme'}
            className="flex h-10 w-10 items-center justify-center rounded-full border border-divider/80 bg-tint/60 text-dark dark:border-white/15 dark:bg-surfaceAlt dark:text-amber-300"
          >
            {isDark ? <HiOutlineSun className="h-5 w-5" /> : <HiOutlineMoon className="h-5 w-5" />}
          </button>
          <button
            type="button"
            onClick={() => setMenuOpen((prev) => !prev)}
            className="inline-flex h-10 w-10 items-center justify-center rounded-lg text-dark transition hover:bg-tint dark:text-white dark:hover:bg-surfaceAlt"
            aria-label={menuOpen ? 'Close navigation menu' : 'Open navigation menu'}
            aria-expanded={menuOpen}
          >
            {menuOpen ? <HiOutlineX className="h-7 w-7" /> : <HiOutlineMenuAlt3 className="h-7 w-7" />}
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
            className="max-h-[calc(100dvh-72px)] overflow-y-auto border-t border-divider/60 bg-white dark:border-white/10 dark:bg-surface md:hidden"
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
            </div>
          </motion.nav>
        )}
      </AnimatePresence>
    </header>
  );
}
