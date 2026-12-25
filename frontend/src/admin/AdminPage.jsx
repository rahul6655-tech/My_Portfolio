import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { toast } from 'react-toastify';
import {
  FaBriefcase,
  FaEnvelope,
  FaExternalLinkAlt,
  FaGraduationCap,
  FaShieldAlt,
  FaSignOutAlt,
  FaTachometerAlt,
  FaTools,
  FaUserEdit,
  FaUserTie,
} from 'react-icons/fa';
import { HiOutlineMenuAlt2, HiOutlineX } from 'react-icons/hi';
import { adminApi, authApi, clearAdminToken, getAdminToken } from '../services/api.js';
import { usePortfolio } from '../context/PortfolioContext.jsx';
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
  { id: 'overview', label: 'Overview', Icon: FaTachometerAlt },
  { id: 'projects', label: 'Projects', Icon: FaBriefcase },
  { id: 'skills', label: 'Skills', Icon: FaTools },
  { id: 'experience', label: 'Experience', Icon: FaUserTie },
  { id: 'education', label: 'Education', Icon: FaGraduationCap },
  { id: 'messages', label: 'Messages', Icon: FaEnvelope },
  { id: 'profile', label: 'About & Profile', Icon: FaUserEdit },
  { id: 'security', label: '2FA Security', Icon: FaShieldAlt },
];

export default function AdminPage() {
  const { refreshPortfolio } = usePortfolio();
  const [checkingAuth, setCheckingAuth] = useState(true);
  const [admin, setAdmin] = useState(null);
  const [overview, setOverview] = useState(null);
  const [activeTab, setActiveTab] = useState('overview');
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);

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
    // Tab-scoped sessionStorage check: closing the tab clears token immediately!
    if (!getAdminToken()) {
      setAdmin(null);
      setCheckingAuth(false);
      return;
    }
    authApi
      .me()
      .then((res) => {
        setAdmin(res.admin);
      })
      .catch(() => {
        clearAdminToken();
        setAdmin(null);
      })
      .finally(() => {
        setCheckingAuth(false);
      });
  }, []);

  // Auto-logout after 30 minutes of inactivity inside the open tab
  useEffect(() => {
    if (!admin) return undefined;
    let idleTimer;
    const resetTimer = () => {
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

  if (checkingAuth) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-dark text-white">
        <motion.div
          animate={{ rotate: 360 }}
          transition={{ duration: 1, repeat: Infinity, ease: 'linear' }}
          className="h-10 w-10 rounded-full border-4 border-white/20 border-t-primary"
        />
      </div>
    );
  }

  if (!admin) {
    return <AdminAuthGate onAuthenticated={(loggedInAdmin) => setAdmin(loggedInAdmin)} />;
  }

  const unreadCount = overview?.stats?.unreadMessagesCount || 0;

  const sidebarContent = (
    <div className="flex h-full flex-col justify-between bg-dark p-5 text-white">
      <div>
        <div className="flex items-center justify-between border-b border-white/10 pb-5">
          <div className="flex items-center gap-3">
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary text-white shadow-lg">
              <FaShieldAlt className="h-5 w-5" />
            </span>
            <div>
              <p className="text-[16px] font-bold leading-tight">Admin Console</p>
              <p className="text-[11px] text-secondary">2FA Protected</p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setMobileSidebarOpen(false)}
            className="rounded-lg p-1 text-white/70 hover:bg-white/10 lg:hidden"
          >
            <HiOutlineX className="h-6 w-6" />
          </button>
        </div>

        <nav className="mt-6 space-y-1.5" aria-label="Admin sections">
          {TABS.map(({ id, label, Icon }) => {
            const active = activeTab === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => {
                  setActiveTab(id);
                  setMobileSidebarOpen(false);
                }}
                className={`relative flex w-full items-center justify-between rounded-xl px-3.5 py-2.5 text-[14px] font-medium transition-colors ${
                  active ? 'text-white' : 'text-white/70 hover:bg-white/5 hover:text-white'
                }`}
              >
                {active && (
                  <motion.span
                    layoutId="admin-sidebar-active"
                    className="absolute inset-0 rounded-xl bg-primary shadow-md"
                    transition={{ type: 'spring', stiffness: 380, damping: 30 }}
                  />
                )}
                <span className="relative z-10 flex items-center gap-3">
                  <Icon className="h-4 w-4" />
                  {label}
                </span>
                {id === 'messages' && unreadCount > 0 && (
                  <span className="relative z-10 rounded-full bg-white px-2 py-0.5 text-[11px] font-bold text-primary">
                    {unreadCount}
                  </span>
                )}
              </button>
            );
          })}
        </nav>
      </div>

      <div className="space-y-2 border-t border-white/10 pt-5">
        <p className="truncate px-2 text-[12px] text-white/60">{admin.email}</p>
        <Link
          to="/"
          className="flex w-full items-center gap-2.5 rounded-xl px-3.5 py-2.5 text-[14px] font-medium text-white/80 transition hover:bg-white/10 hover:text-white"
        >
          <FaExternalLinkAlt className="h-3.5 w-3.5 text-secondary" />
          View Live Portfolio
        </Link>
        <button
          type="button"
          onClick={handleLogout}
          className="flex w-full items-center gap-2.5 rounded-xl px-3.5 py-2.5 text-[14px] font-medium text-primary/90 transition hover:bg-primary/15 hover:text-white"
        >
          <FaSignOutAlt className="h-4 w-4" />
          Sign Out
        </button>
      </div>
    </div>
  );

  return (
    <div className="flex min-h-screen bg-[#f5f9fb]">
      {/* Desktop Sidebar */}
      <aside className="hidden w-64 shrink-0 lg:block">{sidebarContent}</aside>

      {/* Mobile Drawer Sidebar */}
      <AnimatePresence>
        {mobileSidebarOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setMobileSidebarOpen(false)}
            className="fixed inset-0 z-50 bg-dark/60 lg:hidden"
          >
            <motion.aside
              initial={{ x: -280 }}
              animate={{ x: 0 }}
              exit={{ x: -280 }}
              transition={{ type: 'spring', stiffness: 320, damping: 32 }}
              onClick={(e) => e.stopPropagation()}
              className="h-full w-64 shadow-2xl"
            >
              {sidebarContent}
            </motion.aside>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Main Content */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="flex h-16 items-center justify-between border-b border-divider/70 bg-white px-5 lg:hidden">
          <button
            type="button"
            onClick={() => setMobileSidebarOpen(true)}
            className="rounded-lg p-2 text-dark hover:bg-tint"
            aria-label="Open admin menu"
          >
            <HiOutlineMenuAlt2 className="h-6 w-6" />
          </button>
          <span className="text-[16px] font-bold text-dark">Admin Console</span>
          <Link to="/" className="text-[13px] font-medium text-secondary">
            Site
          </Link>
        </header>

        <main className="flex-1 p-5 sm:p-8 lg:p-10">
          <AnimatePresence mode="wait">
            <motion.div
              key={activeTab}
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.22 }}
            >
              {activeTab === 'overview' && <OverviewTab overview={overview} onNavigate={setActiveTab} />}
              {activeTab === 'projects' && <ProjectsTab projects={overview?.projects || []} onChanged={handleDataChanged} />}
              {activeTab === 'skills' && <SkillsTab skills={overview?.skills || []} onChanged={handleDataChanged} />}
              {activeTab === 'experience' && <ExperienceTab experiences={overview?.experiences || []} onChanged={handleDataChanged} />}
              {activeTab === 'education' && <EducationTab education={overview?.education || []} onChanged={handleDataChanged} />}
              {activeTab === 'messages' && <MessagesTab messages={overview?.messages || []} onChanged={handleDataChanged} />}
              {activeTab === 'profile' && <ProfileTab profile={overview?.profile} onChanged={handleDataChanged} />}
              {activeTab === 'security' && <SecurityTab admin={admin} onChanged={async () => {
                const res = await authApi.me();
                setAdmin(res.admin);
                await loadOverview();
              }} />}
            </motion.div>
          </AnimatePresence>
        </main>
      </div>
    </div>
  );
}
