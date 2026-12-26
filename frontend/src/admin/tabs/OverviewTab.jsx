import { useMemo } from 'react';
import { motion } from 'framer-motion';
import {
  FaBriefcase,
  FaCheckCircle,
  FaEnvelope,
  FaFilePdf,
  FaGraduationCap,
  FaShieldAlt,
  FaTimesCircle,
  FaTools,
  FaUserTie,
} from 'react-icons/fa';
import { formatRelativeDateTime } from '../../utils/formatDate.js';

const DONUT_COLORS = ['#1D6FD8', '#00A8CC', '#9B51E0', '#1DB954', '#FF6464', '#F59E0B'];

function DonutBreakdown({ items, total }) {
  const size = 190;
  const stroke = 28;
  const radius = (size - stroke) / 2;
  const circumference = 2 * Math.PI * radius;

  let offset = 0;
  const safeTotal = Math.max(1, total);

  return (
    <div className="flex flex-col items-center gap-5 sm:flex-row sm:items-center sm:justify-around">
      <div className="relative h-[180px] w-[180px] shrink-0 sm:h-[190px] sm:w-[190px]">
        <svg viewBox={`0 0 ${size} ${size}`} className="h-full w-full -rotate-90">
          <circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            fill="none"
            stroke="#EEF2F7"
            strokeWidth={stroke}
          />
          {items.map((item, idx) => {
            const pct = item.value / safeTotal;
            const dash = Math.max(0, pct * circumference - 2);
            const dashOffset = -offset * circumference;
            offset += pct;
            if (item.value === 0) return null;
            return (
              <circle
                key={item.label}
                cx={size / 2}
                cy={size / 2}
                r={radius}
                fill="none"
                stroke={DONUT_COLORS[idx % DONUT_COLORS.length]}
                strokeWidth={stroke}
                strokeDasharray={`${dash} ${circumference}`}
                strokeDashoffset={dashOffset}
                className="transition-all duration-500"
              />
            );
          })}
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
          <span className="text-[28px] font-black leading-none text-[#1A2138]">{total}</span>
          <span className="mt-1 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
            Total Items
          </span>
        </div>
      </div>

      <div className="grid w-full max-w-[230px] grid-cols-1 gap-2">
        {items.map((item, idx) => (
          <div key={item.label} className="flex items-center justify-between gap-2 text-[13px]">
            <span className="flex items-center gap-2 font-medium text-slate-600">
              <span
                className="h-2.5 w-2.5 shrink-0 rounded-full"
                style={{ backgroundColor: DONUT_COLORS[idx % DONUT_COLORS.length] }}
              />
              {item.label}
            </span>
            <span className="font-bold text-[#1A2138]">{item.value}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

export default function OverviewTab({ overview, onNavigate, searchQuery = '' }) {
  const stats = overview?.stats || {};
  const skills = overview?.skills || [];
  const messages = overview?.messages || [];
  const profile = overview?.profile || {};
  const sections = profile?.sections || {};

  const skillCategories = useMemo(() => {
    const map = new Map();
    skills.forEach((s) => {
      const cat = s.category || 'Other';
      const prev = map.get(cat) || { sum: 0, count: 0 };
      map.set(cat, { sum: prev.sum + (Number(s.level) || 0), count: prev.count + 1 });
    });
    return Array.from(map.entries()).map(([category, { sum, count }]) => ({
      category,
      avg: Math.round(sum / count),
      count,
    }));
  }, [skills]);

  const donutItems = [
    { label: 'Projects', value: stats.projectsCount ?? 0 },
    { label: 'Skills', value: stats.skillsCount ?? 0 },
    { label: 'Experience', value: stats.experiencesCount ?? 0 },
    { label: 'Education', value: stats.educationCount ?? 0 },
    { label: 'Messages', value: stats.totalMessagesCount ?? 0 },
  ];
  const totalRecords = donutItems.reduce((acc, i) => acc + i.value, 0);

  const q = searchQuery.trim().toLowerCase();
  const recentMessages = useMemo(() => {
    const filtered = q
      ? messages.filter(
          (m) =>
            m.subject?.toLowerCase().includes(q) ||
            m.name?.toLowerCase().includes(q) ||
            m.email?.toLowerCase().includes(q),
        )
      : messages;
    return filtered.slice(0, 5);
  }, [messages, q]);

  const kpis = [
    { label: 'Projects', value: stats.projectsCount ?? 0, Icon: FaBriefcase, tone: 'bg-[#EBF3FE] text-[#1D6FD8]', tab: 'projects' },
    { label: 'Skills', value: stats.skillsCount ?? 0, Icon: FaTools, tone: 'bg-[#E6F7FA] text-[#00A8CC]', tab: 'skills' },
    { label: 'Experience', value: stats.experiencesCount ?? 0, Icon: FaUserTie, tone: 'bg-[#F3EFFE] text-[#7C3AED]', tab: 'experience' },
    { label: 'Education', value: stats.educationCount ?? 0, Icon: FaGraduationCap, tone: 'bg-[#FFF7E6] text-[#D97706]', tab: 'education' },
    { label: 'Unread Inbox', value: stats.unreadMessagesCount ?? 0, Icon: FaEnvelope, tone: 'bg-[#FFF0F0] text-[#FF6464]', tab: 'messages' },
    {
      label: 'Resume File',
      value: stats.hasUploadedResume ? 'PDF Live' : 'Auto .txt',
      Icon: FaFilePdf,
      tone: stats.hasUploadedResume ? 'bg-emerald-50 text-emerald-600' : 'bg-amber-50 text-amber-600',
      tab: 'profile',
      subTab: 'contact',
    },
    { label: 'Active Sessions', value: stats.activeSessionsCount ?? 1, Icon: FaShieldAlt, tone: 'bg-slate-100 text-[#1A2138]', tab: 'security' },
  ];

  const sectionFlags = [
    { key: 'about', label: 'About & Stats' },
    { key: 'projects', label: 'Projects' },
    { key: 'experience', label: 'Experience' },
    { key: 'education', label: 'Education' },
    { key: 'skills', label: 'Skills & Expertise' },
    { key: 'cta', label: 'Contact CTA Banner' },
  ];

  return (
    <div className="space-y-5">
      {/* Top 2x Figma-inspired Analytics Cards */}
      <div className="grid grid-cols-1 gap-5 xl:grid-cols-2">
        {/* Card 1: Skills Proficiency by Category */}
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          className="rounded-2xl bg-white p-5 shadow-[0_2px_12px_rgba(15,23,42,0.04)] sm:p-6"
        >
          <div className="mb-5 flex items-center justify-between gap-2">
            <div>
              <h2 className="text-[18px] font-bold text-[#1A2138]">Skills Overview</h2>
              <p className="text-[12.5px] text-slate-400">Average proficiency by category</p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('skills')}
              className="text-[12.5px] font-semibold text-[#1D6FD8] hover:underline"
            >
              Manage
            </button>
          </div>

          {skillCategories.length === 0 ? (
            <p className="py-12 text-center text-[13.5px] text-slate-400">
              No skills added yet.
            </p>
          ) : (
            <div className="space-y-3.5">
              {skillCategories.map((cat, idx) => (
                <div key={cat.category} className="space-y-1.5">
                  <div className="flex items-center justify-between text-[13px]">
                    <span className="font-semibold text-[#334155]">
                      {cat.category} <span className="text-[11.5px] font-normal text-slate-400">({cat.count})</span>
                    </span>
                    <span className="font-bold text-[#1A2138]">{cat.avg}%</span>
                  </div>
                  <div className="h-2.5 w-full overflow-hidden rounded-full bg-slate-100">
                    <motion.div
                      initial={{ width: 0 }}
                      animate={{ width: `${cat.avg}%` }}
                      transition={{ duration: 0.65, delay: idx * 0.06, ease: 'easeOut' }}
                      className="h-full rounded-full"
                      style={{ backgroundColor: DONUT_COLORS[idx % DONUT_COLORS.length] }}
                    />
                  </div>
                </div>
              ))}
            </div>
          )}
        </motion.div>

        {/* Card 2: Portfolio Content Statistics (Donut Chart) */}
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.06 }}
          className="rounded-2xl bg-white p-5 shadow-[0_2px_12px_rgba(15,23,42,0.04)] sm:p-6"
        >
          <div className="mb-4 flex items-center justify-between gap-2">
            <div>
              <h2 className="text-[18px] font-bold text-[#1A2138]">Statistics</h2>
              <p className="text-[12.5px] text-slate-400">Live MongoDB content breakdown</p>
            </div>
            <span className="rounded-full bg-[#EBF3FE] px-2.5 py-0.5 text-[11px] font-bold text-[#1D6FD8]">
              Live
            </span>
          </div>

          <DonutBreakdown items={donutItems} total={totalRecords} />
        </motion.div>
      </div>

      {/* Spacious KPI Grid (no cramped 7-column strip on 1280px laptops) */}
      <div className="grid grid-cols-2 gap-3.5 sm:grid-cols-3 lg:grid-cols-4">
        {kpis.map((card) => (
          <button
            key={card.label}
            type="button"
            onClick={() => onNavigate(card.tab, card.subTab)}
            className="flex items-center gap-3.5 rounded-2xl bg-white p-4 text-left shadow-[0_2px_12px_rgba(15,23,42,0.04)] transition-[transform,box-shadow] duration-200 hover:-translate-y-0.5 hover:shadow-md"
          >
            <span className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${card.tone}`}>
              <card.Icon className="h-4 w-4" />
            </span>
            <div className="min-w-0">
              <p className="text-[20px] font-black leading-tight text-[#1A2138]">{card.value}</p>
              <p className="truncate text-[12px] font-medium text-slate-500">{card.label}</p>
            </div>
          </button>
        ))}
      </div>

      {/* Bottom 2x Cards (Figma Assigned Risks / Action Items layout adapted to Portfolio CMS) */}
      <div className="grid grid-cols-1 gap-5 xl:grid-cols-2">
        {/* Recent Contact Messages */}
        <div className="rounded-2xl bg-white p-5 shadow-[0_2px_12px_rgba(15,23,42,0.04)] sm:p-6">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-[18px] font-bold text-[#1A2138]">Recent Inquiries</h2>
            <button
              type="button"
              onClick={() => onNavigate('messages')}
              className="text-[12.5px] font-semibold text-[#1D6FD8] hover:underline"
            >
              Open inbox
            </button>
          </div>

          {recentMessages.length === 0 ? (
            <div className="flex min-h-[150px] flex-col items-center justify-center rounded-xl bg-slate-50/80 px-4 text-center">
              <p className="text-[13.5px] text-slate-400">
                {q ? 'No inquiries match your search.' : 'There are no messages yet.'}
              </p>
            </div>
          ) : (
            <div className="divide-y divide-slate-100">
              {recentMessages.map((msg) => (
                <button
                  key={msg.id}
                  type="button"
                  onClick={() => onNavigate('messages')}
                  className="flex w-full items-center justify-between gap-3 py-3 text-left transition hover:bg-slate-50/80 rounded-lg px-2 -mx-2"
                >
                  <div className="min-w-0">
                    <p className="truncate text-[13.5px] font-bold text-[#1A2138]">
                      {!msg.read && <span className="mr-2 inline-block h-2 w-2 rounded-full bg-primary" />}
                      {msg.subject}
                    </p>
                    <p className="truncate text-[12px] text-slate-400">
                      {msg.name} · {msg.email}
                    </p>
                  </div>
                  <span className="shrink-0 text-[11.5px] text-slate-400">
                    {formatRelativeDateTime(msg.createdAt)}
                  </span>
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Public Site Sections Status */}
        <div className="rounded-2xl bg-white p-5 shadow-[0_2px_12px_rgba(15,23,42,0.04)] sm:p-6">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-[18px] font-bold text-[#1A2138]">Site Sections &amp; Pagination</h2>
            <button
              type="button"
              onClick={() => onNavigate('profile')}
              className="text-[12.5px] font-semibold text-[#1D6FD8] hover:underline"
            >
              Configure
            </button>
          </div>

          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
            {sectionFlags.map((sec) => {
              const enabled = sections[sec.key] !== false;
              return (
                <div
                  key={sec.key}
                  className="flex items-center justify-between rounded-xl border border-slate-100 bg-slate-50/70 px-3.5 py-2.5 text-[13px]"
                >
                  <span className="font-semibold text-[#334155]">{sec.label}</span>
                  {enabled ? (
                    <span className="inline-flex items-center gap-1 text-[11.5px] font-bold text-emerald-600">
                      <FaCheckCircle className="h-3.5 w-3.5" /> Visible
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1 text-[11.5px] font-bold text-slate-400">
                      <FaTimesCircle className="h-3.5 w-3.5" /> Hidden
                    </span>
                  )}
                </div>
              );
            })}
          </div>

          <div className="mt-4 flex flex-wrap items-center justify-between gap-2 rounded-xl bg-[#EBF3FE] px-4 py-3 text-[12.5px] text-[#1E3A5F]">
            <span>
              Projects per page: <strong>{profile.projectsPerPage || 3}</strong>
            </span>
            <span>
              Availability badge: <strong>{profile.availabilityEnabled !== false ? 'On' : 'Off'}</strong>
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
