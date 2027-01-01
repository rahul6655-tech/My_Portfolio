import { useCallback, useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { toast } from 'react-toastify';
import {
  FaBars,
  FaBell,
  FaBriefcase,
  FaChevronDown,
  FaEnvelope,
  FaExternalLinkAlt,
  FaGraduationCap,
  FaPlus,
  FaSearch,
  FaShieldAlt,
  FaSignOutAlt,
  FaTachometerAlt,
  FaTimes,
  FaTools,
  FaUserEdit,
  FaUserTie,
} from 'react-icons/fa';
import { adminApi, authApi, clearAdminToken, getAdminToken } from '../services/api.js';
import { usePortfolio } from '../context/PortfolioContext.jsx';
import { useDebounce } from '../hooks/useDebounce.js';
import BrandLogo from '../components/BrandLogo.jsx';
import AdminAuthGate from './AdminAuthGate.jsx';
import OverviewTab from './tabs/OverviewTab.jsx';
import SkillsTab from './tabs/SkillsTab.jsx';
import ProjectsTab from './tabs/ProjectsTab.jsx';
import ExperienceTab from './tabs/ExperienceTab.jsx';
import EducationTab from './tabs/EducationTab.jsx';
import MessagesTab from './tabs/MessagesTab.jsx';
import ProfileTab from './tabs/ProfileTab.jsx';
import SecurityTab from './tabs/SecurityTab.jsx';

const TABS = [
  { id: 'overview', label: 'Dashboard', Icon: FaTachometerAlt },
  { id: 'projects', label: 'Projects', Icon: FaBriefcase, addLabel: 'Add Project' },
  { id: 'skills', label: 'Skills', Icon: FaTools, addLabel: 'Add Skill' },
  { id: 'experience', label: 'Experience', Icon: FaUserTie, addLabel: 'Add Experience' },
  { id: 'education', label: 'Education', Icon: FaGraduationCap, addLabel: 'Add Education' },
  { id: 'messages', label: 'Messages', Icon: FaEnvelope },
  { id: 'profile', label: 'Site & Profile', Icon: FaUserEdit },
  { id: 'security', label: '2FA Security', Icon: FaShieldAlt },
];

export default function AdminPage() {
  const { refreshPortfolio } = usePortfolio();
  const [checkingAuth, setCheckingAuth] = useState(true);
  const [admin, setAdmin] = useState(null);
  const [overview, setOverview] = useState(null);
  const [activeTab, setActiveTab] = useState('overview');
  const [profileSubTab, setProfileSubTab] = useState('hero');
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);
  const [accountMenuOpen, setAccountMenuOpen] = useState(false);
  const [quickSearch, setQuickSearch] = useState('');
  const debouncedQuickSearch = useDebounce(quickSearch, 250);
  const [addSignal, setAddSignal] = useState({ tab: '', count: 0 });
  const accountMenuRef = useRef(null);

  const loadOverview = useCallback(async () => {
    try {
      const data = await adminApi.getOverview();
      setOverview(data);
    } catch (err) {
      if (err.status === 401 || err.status === 403) {
        clearAdminToken();
        setAdmin(null);
      } else {
        toast.error(err.message || 'Could not load admin data.');
      }
    }
  }, []);

  useEffect(() => {
    if (!getAdminToken()) {
      setAdmin(null);
      setCheckingAuth(false);
      return;
    }
    authApi
      .me()
      .then((res) => setAdmin(res.admin))
      .catch(() => {
        clearAdminToken();
        setAdmin(null);
      })
      .finally(() => setCheckingAuth(false));
  }, []);

  // Close account dropdown on outside click
  useEffect(() => {
    if (!accountMenuOpen) return undefined;
    const onDown = (e) => {
      if (accountMenuRef.current && !accountMenuRef.current.contains(e.target)) {
        setAccountMenuOpen(false);
      }
    };
    window.addEventListener('mousedown', onDown);
    return () => window.removeEventListener('mousedown', onDown);
  }, [accountMenuOpen]);

  // Auto-logout after 30 minutes of inactivity (throttled so mousemove never spams timers)
  useEffect(() => {
    if (!admin) return undefined;
    let idleTimer;
    let lastReset = 0;
    const resetTimer = () => {
      const now = Date.now();
      if (now - lastReset < 5000) return;
      lastReset = now;
      window.clearTimeout(idleTimer);
      idleTimer = window.setTimeout(() => {
        authApi.logout().catch(() => {});
        clearAdminToken();
        setAdmin(null);
        setOverview(null);
        toast.info('Signed out after 30 minutes of inactivity.');
      }, 30 * 60 * 1000);
    };
    const events = ['mousemove', 'keydown', 'click', 'scroll'];
    events.forEach((ev) => window.addEventListener(ev, resetTimer, { passive: true }));
    resetTimer();
    return () => {
      window.clearTimeout(idleTimer);
      events.forEach((ev) => window.removeEventListener(ev, resetTimer));
    };
  }, [admin]);

  useEffect(() => {
    if (admin) {
      loadOverview();
    }
  }, [admin, loadOverview]);

  const handleDataChanged = useCallback(async () => {
    await Promise.all([loadOverview(), refreshPortfolio()]);
  }, [loadOverview, refreshPortfolio]);

  const handleLogout = async () => {
    try {
      await authApi.logout();
    } catch {}
    clearAdminToken();
    setAdmin(null);
    setOverview(null);
    toast.info('Signed out safely.');
  };

  const triggerQuickAdd = (tabId = activeTab) => {
    const targetTab = ['projects', 'skills', 'experience', 'education'].includes(tabId) ? tabId : 'projects';
    setActiveTab(targetTab);
    setAddSignal((prev) => ({ tab: targetTab, count: prev.count + 1 }));
  };

  const clearAddSignal = useCallback(() => {
    setAddSignal({ tab: '', count: 0 });
  }, []);

  const navigateToTab = useCallback((tabId, subTab = null) => {
    setAddSignal({ tab: '', count: 0 });
    if (tabId === 'profile' && subTab) {
      setProfileSubTab(subTab);
    }
    setActiveTab(tabId);
    setMobileSidebarOpen(false);
  }, []);

  if (checkingAuth) {
    return (
      <div className="flex min-h-[100dvh] flex-col items-center justify-center gap-4 bg-[#F4F6F9]">
        <BrandLogo size="lg" tone="dark" />
        <motion.div
          animate={{ rotate: 360 }}
          transition={{ duration: 0.9, repeat: Infinity, ease: 'linear' }}
          className="h-8 w-8 rounded-full border-[3px] border-slate-200 border-t-[#0284C7]"
        />
      </div>
    );
  }

  if (!admin) {
    return <AdminAuthGate onAuthenticated={(loggedInAdmin) => setAdmin(loggedInAdmin)} />;
  }

  const profile = overview?.profile;
  const unreadCount = overview?.stats?.unreadMessagesCount || 0;
  const adminName = profile?.name || admin.email?.split('@')[0] || 'Admin';
  const currentTabMeta = TABS.find((t) => t.id === activeTab) || TABS[0];
  const primaryAddLabel = currentTabMeta.addLabel || 'Add Project';
  const primaryAddTarget = currentTabMeta.addLabel ? currentTabMeta.id : 'projects';

  const sidebarContent = (isDrawer = false) => (
    <div className="flex h-full flex-col justify-between gap-4 overflow-y-auto thin-scroll">
      {/* Floating Nav Card (Internal Management Figma inspired) */}
      <div className="rounded-2xl bg-white p-3.5 shadow-[0_2px_12px_rgba(15,23,42,0.04)]">
        {isDrawer && (
          <div className="mb-3 flex items-center justify-between border-b border-slate-100 px-2 pb-3">
            <BrandLogo profile={profile} size="md" tone="dark" showWordmark subtitle="CMS" />
            <button
              type="button"
              onClick={() => setMobileSidebarOpen(false)}
              className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
              aria-label="Close menu"
            >
              <FaTimes className="h-4 w-4" />
            </button>
          </div>
        )}

        <nav className="space-y-1" aria-label="Admin sections">
          {TABS.map(({ id, label, Icon }) => {
            const active = activeTab === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => navigateToTab(id)}
                className={`relative flex w-full items-center justify-between rounded-xl px-3.5 py-2.5 text-[14px] font-semibold transition-colors ${
                  active
                    ? 'text-[#1D6FD8]'
                    : 'text-[#4B5563] hover:bg-slate-50 hover:text-[#111827]'
                }`}
              >
                {active && (
                  <motion.span
                    layoutId={isDrawer ? 'admin-nav-active-drawer' : 'admin-nav-active'}
                    className="absolute inset-0 rounded-xl bg-[#EBF3FE]"
                    transition={{ type: 'spring', stiffness: 400, damping: 32 }}
                  />
                )}
                <span className="relative z-10 flex items-center gap-3">
                  <Icon className={`h-[15px] w-[15px] ${active ? 'text-[#1D6FD8]' : 'text-slate-400'}`} />
                  {label}
                </span>
                {id === 'messages' && unreadCount > 0 && (
                  <span className="relative z-10 rounded-full bg-primary px-2 py-0.5 text-[10.5px] font-bold text-white">
                    {unreadCount}
                  </span>
                )}
              </button>
            );
          })}
        </nav>
      </div>

      {/* Bottom Floating Brand / Workspace Card */}
      <div className="rounded-2xl bg-white p-4 text-center shadow-[0_2px_12px_rgba(15,23,42,0.04)]">
        <div className="flex justify-center">
          <BrandLogo profile={profile} size="lg" tone="dark" />
        </div>
        <p className="mt-2.5 text-[13px] font-black tracking-wide text-[#1A2138]">
          {profile?.name ? `${profile.name.split(' ')[0].toUpperCase()} CMS` : 'PORTFOLIO CMS'}
        </p>
        <p className="mt-0.5 text-[11px] font-medium text-slate-400">MongoDB · 2FA Active</p>

        <div className="mt-3.5 flex flex-col gap-1.5 border-t border-slate-100 pt-3">
          <Link
            to="/"
            className="flex items-center justify-center gap-2 rounded-lg bg-slate-50 px-3 py-2 text-[12.5px] font-semibold text-[#1A2138] transition hover:bg-[#EBF3FE] hover:text-[#1D6FD8]"
          >
            <FaExternalLinkAlt className="h-3 w-3 text-[#00A8CC]" />
            View Live Site
          </Link>
          <button
            type="button"
            onClick={handleLogout}
            className="flex items-center justify-center gap-2 rounded-lg px-3 py-2 text-[12.5px] font-semibold text-primary transition hover:bg-primary/10"
          >
            <FaSignOutAlt className="h-3.5 w-3.5" />
            Sign Out
          </button>
        </div>
      </div>
    </div>
  );

  return (
    <div className="flex min-h-[100dvh] flex-col bg-[#F4F6F9] text-[#1A2138]">
      {/* Top White Header Bar (matches Internal Management Tool Figma structure) */}
      <header className="sticky top-0 z-30 flex h-16 shrink-0 items-center justify-between gap-3 border-b border-slate-200/70 bg-white px-4 sm:px-6">
        {/* Left: Mobile Menu + Account Profile Cluster */}
        <div className="flex min-w-0 items-center gap-2 sm:gap-3">
          <button
            type="button"
            onClick={() => setMobileSidebarOpen(true)}
            className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-[#1A2138] hover:bg-slate-100 lg:hidden"
            aria-label="Open admin menu"
          >
            <FaBars className="h-4 w-4" />
          </button>

          <div ref={accountMenuRef} className="relative lg:w-[238px]">
            <button
              type="button"
              onClick={() => setAccountMenuOpen((o) => !o)}
              className="flex w-full items-center gap-2.5 rounded-xl px-1.5 py-1 text-left transition hover:bg-slate-50"
            >
              {profile?.avatarUrl ? (
                <img
                  src={profile.avatarUrl}
                  alt={adminName}
                  className="h-9 w-9 shrink-0 rounded-full object-cover object-top ring-2 ring-slate-100"
                />
              ) : (
                <span className="flex h-9 w-9 shrink-0 items-center justify-center overflow-hidden rounded-full bg-[#19223B]">
                  <BrandLogo profile={profile} size="xs" tone="light" />
                </span>
              )}
              <span className="hidden min-w-0 flex-1 truncate text-[15px] font-bold text-[#1A2138] sm:block">
                {adminName}
              </span>
              <FaChevronDown className="hidden h-3 w-3 shrink-0 text-slate-400 sm:block" />
            </button>

            <AnimatePresence>
              {accountMenuOpen && (
                <motion.div
                  initial={{ opacity: 0, y: 6, scale: 0.97 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: 4, scale: 0.97 }}
                  transition={{ duration: 0.16 }}
                  className="absolute left-0 top-12 z-40 w-60 rounded-2xl border border-slate-200/80 bg-white p-2 shadow-xl"
                >
                  <div className="border-b border-slate-100 px-3 py-2.5">
                    <p className="truncate text-[13.5px] font-bold text-[#1A2138]">{adminName}</p>
                    <p className="truncate text-[11.5px] text-slate-400">{admin.email}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setActiveTab('profile');
                      setAccountMenuOpen(false);
                    }}
                    className="mt-1 flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-[13px] font-medium text-slate-700 hover:bg-slate-50"
                  >
                    <FaUserEdit className="h-3.5 w-3.5 text-[#1D6FD8]" /> Site &amp; Profile Settings
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setActiveTab('security');
                      setAccountMenuOpen(false);
                    }}
                    className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-[13px] font-medium text-slate-700 hover:bg-slate-50"
                  >
                    <FaShieldAlt className="h-3.5 w-3.5 text-[#00A8CC]" /> 2FA Security
                  </button>
                  <Link
                    to="/"
                    className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-[13px] font-medium text-slate-700 hover:bg-slate-50"
                  >
                    <FaExternalLinkAlt className="h-3 w-3 text-emerald-600" /> View Live Portfolio
                  </Link>
                  <button
                    type="button"
                    onClick={handleLogout}
                    className="mt-1 flex w-full items-center gap-2.5 rounded-xl border-t border-slate-100 px-3 pt-2.5 pb-2 text-[13px] font-semibold text-primary hover:bg-primary/5"
                  >
                    <FaSignOutAlt className="h-3.5 w-3.5" /> Sign Out
                  </button>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </div>

        {/* Center: Live Quick Search with Jump Results */}
        <div className="relative hidden max-w-md flex-1 md:block">
          <FaSearch className="pointer-events-none absolute left-3.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#008CA8]" />
          <input
            type="search"
            value={quickSearch}
            onChange={(e) => setQuickSearch(e.target.value)}
            placeholder="Quick search projects, skills, messages..."
            className="w-full rounded-xl bg-slate-50 py-2 pl-10 pr-4 text-[13.5px] text-[#1A2138] placeholder:text-slate-400 transition focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#008CA8]/20"
          />
          {debouncedQuickSearch.trim().length >= 2 && activeTab === 'overview' && (() => {
            const q = debouncedQuickSearch.trim().toLowerCase();
            const hits = [
              ...(overview?.projects || [])
                .filter((p) => p.title?.toLowerCase().includes(q) || p.category?.toLowerCase().includes(q))
                .slice(0, 3)
                .map((p) => ({ tab: 'projects', label: p.title, meta: 'Project' })),
              ...(overview?.skills || [])
                .filter((s) => s.name?.toLowerCase().includes(q) || s.category?.toLowerCase().includes(q))
                .slice(0, 3)
                .map((s) => ({ tab: 'skills', label: s.name, meta: `Skill · ${s.category}` })),
              ...(overview?.messages || [])
                .filter((m) => m.subject?.toLowerCase().includes(q) || m.name?.toLowerCase().includes(q))
                .slice(0, 2)
                .map((m) => ({ tab: 'messages', label: m.subject, meta: `Inquiry · ${m.name}` })),
            ];
            return (
              <div className="absolute left-0 right-0 top-11 z-40 rounded-2xl border border-slate-200/80 bg-white p-1.5 shadow-xl">
                {hits.length === 0 ? (
                  <p className="px-3 py-2.5 text-[12.5px] text-slate-400">No matches found.</p>
                ) : (
                  hits.map((hit, idx) => (
                    <button
                      key={`${hit.tab}-${hit.label}-${idx}`}
                      type="button"
                      onClick={() => setActiveTab(hit.tab)}
                      className="flex w-full items-center justify-between rounded-xl px-3 py-2 text-left text-[13px] hover:bg-slate-50"
                    >
                      <span className="truncate font-semibold text-[#1A2138]">{hit.label}</span>
                      <span className="ml-2 shrink-0 text-[11px] font-medium text-[#008CA8]">{hit.meta}</span>
                    </button>
                  ))
                )}
              </div>
            );
          })()}
        </div>

        {/* Right: Notification Bell + Contextual Pill Add CTA */}
        <div className="flex shrink-0 items-center gap-2 sm:gap-3">
          <button
            type="button"
            onClick={() => setActiveTab('messages')}
            aria-label={`Notifications (${unreadCount} unread messages)`}
            className="relative flex h-9 w-9 items-center justify-center rounded-xl text-[#1D6FD8] transition hover:bg-[#EBF3FE]"
          >
            <FaBell className="h-4 w-4" />
            {unreadCount > 0 && (
              <span className="absolute right-1 top-1 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-primary px-1 text-[9.5px] font-bold text-white">
                {unreadCount}
              </span>
            )}
          </button>

          <button
            type="button"
            onClick={() => triggerQuickAdd(primaryAddTarget)}
            className="inline-flex h-9 items-center gap-1.5 rounded-full bg-[#1DB954] px-3.5 text-[12.5px] font-bold text-white shadow-sm transition hover:bg-[#17a348] active:scale-[0.97] sm:px-4 sm:text-[13px]"
          >
            <FaPlus className="h-3 w-3" />
            <span className="hidden min-[420px]:inline">{primaryAddLabel}</span>
            <span className="min-[420px]:hidden">Add</span>
          </button>
        </div>
      </header>

      {/* Main Workspace Area: Floating Sidebar + Content Canvas */}
      <div className="flex flex-1 gap-5 p-4 sm:p-5 lg:gap-6 lg:p-6">
        {/* Desktop Floating Sidebar Column */}
        <aside className="sticky top-[88px] hidden h-[calc(100dvh-112px)] w-[240px] shrink-0 lg:block">
          {sidebarContent(false)}
        </aside>

        {/* Mobile Drawer Sidebar */}
        <AnimatePresence>
          {mobileSidebarOpen && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setMobileSidebarOpen(false)}
              className="fixed inset-0 z-50 bg-slate-900/45 backdrop-blur-[1px] lg:hidden"
            >
              <motion.aside
                initial={{ x: -290 }}
                animate={{ x: 0 }}
                exit={{ x: -290 }}
                transition={{ type: 'spring', stiffness: 340, damping: 32 }}
                onClick={(e) => e.stopPropagation()}
                className="h-full w-[264px] bg-[#F4F6F9] p-3.5 shadow-2xl"
              >
                {sidebarContent(true)}
              </motion.aside>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Active Panel View */}
        <main className="min-w-0 flex-1">
          {/* Mobile Quick Search */}
          <div className="relative mb-4 md:hidden">
            <FaSearch className="pointer-events-none absolute left-3.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#1D6FD8]" />
            <input
              type="search"
              value={quickSearch}
              onChange={(e) => setQuickSearch(e.target.value)}
              placeholder="Quick search..."
              className="w-full rounded-xl bg-white py-2.5 pl-10 pr-4 text-[13.5px] text-[#1A2138] placeholder:text-slate-400 shadow-sm focus:outline-none focus:ring-2 focus:ring-[#1D6FD8]/20"
            />
          </div>

          <AnimatePresence mode="wait">
            <motion.div
              key={activeTab}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.2 }}
            >
              {activeTab === 'overview' && (
                <OverviewTab
                  overview={overview}
                  onNavigate={navigateToTab}
                  searchQuery={debouncedQuickSearch}
                />
              )}
              {activeTab === 'projects' && (
                <ProjectsTab
                  projects={overview?.projects || []}
                  onChanged={handleDataChanged}
                  searchQuery={debouncedQuickSearch}
                  openAddCount={addSignal.tab === 'projects' ? addSignal.count : 0}
                  onAddConsumed={clearAddSignal}
                />
              )}
              {activeTab === 'skills' && (
                <SkillsTab
                  skills={overview?.skills || []}
                  onChanged={handleDataChanged}
                  searchQuery={debouncedQuickSearch}
                  openAddCount={addSignal.tab === 'skills' ? addSignal.count : 0}
                  onAddConsumed={clearAddSignal}
                />
              )}
              {activeTab === 'experience' && (
                <ExperienceTab
                  experiences={overview?.experiences || []}
                  onChanged={handleDataChanged}
                  searchQuery={debouncedQuickSearch}
                  openAddCount={addSignal.tab === 'experience' ? addSignal.count : 0}
                  onAddConsumed={clearAddSignal}
                />
              )}
              {activeTab === 'education' && (
                <EducationTab
                  education={overview?.education || []}
                  onChanged={handleDataChanged}
                  searchQuery={debouncedQuickSearch}
                  openAddCount={addSignal.tab === 'education' ? addSignal.count : 0}
                  onAddConsumed={clearAddSignal}
                />
              )}
              {activeTab === 'messages' && (
                <MessagesTab
                  messages={overview?.messages || []}
                  onChanged={handleDataChanged}
                  searchQuery={debouncedQuickSearch}
                />
              )}
              {activeTab === 'profile' && (
                <ProfileTab
                  profile={overview?.profile}
                  onChanged={handleDataChanged}
                  initialSubTab={profileSubTab}
                />
              )}
              {activeTab === 'security' && (
                <SecurityTab
                  admin={admin}
                  onChanged={async () => {
                    const res = await authApi.me();
                    setAdmin(res.admin);
                    await loadOverview();
                  }}
                />
              )}
            </motion.div>
          </AnimatePresence>
        </main>
      </div>
    </div>
  );
}
