import { motion } from 'framer-motion';
import {
  FaBriefcase,
  FaEnvelope,
  FaFilePdf,
  FaGraduationCap,
  FaPlus,
  FaShieldAlt,
  FaTools,
  FaUserTie,
} from 'react-icons/fa';
import { formatRelativeDateTime } from '../../utils/formatDate.js';

export default function OverviewTab({ overview, onNavigate }) {
  const stats = overview?.stats || {};
  const firstName = (overview?.profile?.name || 'Admin').split(' ')[0];

  const cards = [
    { label: 'Total Projects', value: stats.projectsCount ?? 0, Icon: FaBriefcase, tone: 'bg-badge text-white', tab: 'projects' },
    { label: 'Skills & Soft Skills', value: stats.skillsCount ?? 0, Icon: FaTools, tone: 'bg-secondary text-white', tab: 'skills' },
    { label: 'Work Experience', value: stats.experiencesCount ?? 0, Icon: FaUserTie, tone: 'bg-primary text-white', tab: 'experience' },
    { label: 'Education Entries', value: stats.educationCount ?? 0, Icon: FaGraduationCap, tone: 'bg-dark text-white', tab: 'education' },
    { label: 'Unread Messages', value: stats.unreadMessagesCount ?? 0, Icon: FaEnvelope, tone: 'bg-tint text-dark', tab: 'messages' },
    {
      label: 'Resume Status',
      value: stats.hasUploadedResume ? 'PDF Live' : 'Auto .txt',
      Icon: FaFilePdf,
      tone: stats.hasUploadedResume ? 'bg-emerald-50 text-emerald-700' : 'bg-amber-50 text-amber-700',
      tab: 'profile',
    },
    {
      label: 'Active Sessions',
      value: stats.activeSessionsCount ?? 1,
      Icon: FaShieldAlt,
      tone: 'bg-indigo-50 text-indigo-700',
      tab: 'security',
    },
  ];

  return (
    <div className="space-y-8">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-[26px] font-bold text-dark">Welcome back, {firstName}</h1>
          <p className="text-[14px] text-light">
            Manage your projects, skills, experience, education, resume, inbox, and Email 2FA security.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button type="button" onClick={() => onNavigate('projects')} className="btn-primary rounded-lg py-2 text-[14px]">
            <FaPlus className="h-3.5 w-3.5" /> Add Project
          </button>
          <button type="button" onClick={() => onNavigate('skills')} className="btn-dark rounded-lg py-2 text-[14px]">
            <FaPlus className="h-3.5 w-3.5" /> Add Skill
          </button>
          <button type="button" onClick={() => onNavigate('profile')} className="btn-outline py-2 text-[14px]">
            <FaFilePdf className="h-3.5 w-3.5 text-primary" /> Resume &amp; About
          </button>
        </div>
      </div>

      {/* Animated KPI Grid */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        {cards.map((card, idx) => (
          <motion.button
            type="button"
            key={card.label}
            onClick={() => onNavigate(card.tab)}
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.3, delay: idx * 0.04 }}
            whileHover={{ y: -3 }}
            className="rounded-xl border border-divider/70 bg-white p-5 text-left shadow-card transition hover:border-secondary/50"
          >
            <div className="flex items-center justify-between gap-2">
              <span className="text-[12.5px] font-medium text-light">{card.label}</span>
              <span className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg ${card.tone}`}>
                <card.Icon className="h-4 w-4" />
              </span>
            </div>
            <p className="mt-3 text-[26px] font-black text-dark">{card.value}</p>
          </motion.button>
        ))}
      </div>

      {/* Recent Inbox */}
      <div className="rounded-xl border border-divider/70 bg-white p-6 shadow-card">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-[18px] font-bold text-dark">Recent Contact Messages</h2>
          <button
            type="button"
            onClick={() => onNavigate('messages')}
            className="text-[13px] font-medium text-secondary hover:underline"
          >
            View inbox
          </button>
        </div>
        {(overview?.messages || []).length === 0 ? (
          <p className="rounded-lg bg-tint/50 p-6 text-center text-[14px] text-light">
            No messages yet. Messages submitted from the public Contact page will appear here.
          </p>
        ) : (
          <div className="divide-y divide-divider/70">
            {overview.messages.slice(0, 4).map((msg) => (
              <div key={msg.id} className="flex items-center justify-between gap-4 py-3">
                <div className="min-w-0">
                  <p className="truncate text-[14px] font-bold text-dark">
                    {!msg.read && <span className="mr-2 inline-block h-2 w-2 rounded-full bg-primary" />}
                    {msg.subject}
                  </p>
                  <p className="truncate text-[13px] text-light">
                    {msg.name} · {msg.email}
                  </p>
                </div>
                <span className="shrink-0 text-[12px] text-light">{formatRelativeDateTime(msg.createdAt)}</span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
