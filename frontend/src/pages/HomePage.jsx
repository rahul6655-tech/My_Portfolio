import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  FaArrowDown,
  FaArrowRight,
  FaBriefcase,
  FaCheckCircle,
  FaCode,
  FaDatabase,
  FaDownload,
  FaEnvelope,
  FaGithub,
  FaGraduationCap,
  FaLinkedin,
  FaPhoneAlt,
} from 'react-icons/fa';
import { HiOutlineSparkles } from 'react-icons/hi';
import { usePortfolio } from '../context/PortfolioContext.jsx';
import { getSkillIcon } from '../utils/iconMap.js';
import WorkCard from '../components/WorkCard.jsx';
import PageTransition from '../components/PageTransition.jsx';
import RoleTypewriter from '../components/RoleTypewriter.jsx';

export default function HomePage() {
  const { profile, skills, projects, experiences, education, loading } = usePortfolio();
  const [skillCategory, setSkillCategory] = useState('All');

  const featuredWorks = useMemo(() => {
    const featured = projects.filter((p) => p.featured);
    return (featured.length > 0 ? featured : projects).slice(0, 3);
  }, [projects]);

  const skillCategories = useMemo(() => {
    const unique = Array.from(new Set(skills.map((s) => s.category)));
    return ['All', ...unique];
  }, [skills]);

  const visibleSkills = useMemo(() => {
    if (skillCategory === 'All') return skills;
    return skills.filter((s) => s.category === skillCategory);
  }, [skills, skillCategory]);

  const roles = useMemo(
    () => [
      profile?.role || 'Frontend Developer',
      'React.js Developer',
      'MERN Stack Developer',
      'Responsive UI Developer',
      'API Integration Developer',
    ],
    [profile?.role],
  );

  const primaryEdu = education[0];
  const educationStat = useMemo(() => {
    const raw = String(primaryEdu?.yearOrStatus || '').trim();
    if (!raw) return null;
    const semMatch = raw.match(/(\d+\s*(?:st|nd|rd|th)?\s*sem(?:ester)?)/i);
    if (semMatch) {
      return {
        label: 'Current Semester',
        value: semMatch[1].replace(/semester/i, 'Sem').replace(/\s+/g, ' '),
      };
    }
    const shortVal = raw.length > 14 ? raw.slice(0, 14).trim() : raw;
    return { label: 'Education Status', value: shortVal };
  }, [primaryEdu?.yearOrStatus]);

  const stats = [
    { label: 'Projects Built', value: `${projects.length}+` },
    { label: 'Skills & Tools', value: `${skills.length}+` },
    experiences[0]?.duration ? { label: 'Internship', value: experiences[0].duration } : null,
    educationStat,
  ].filter(Boolean);

  if (loading && !profile) {
    return (
      <div className="mx-auto max-w-[1152px] px-5 py-24 sm:px-8 lg:px-14">
        <div className="animate-pulse space-y-6">
          <div className="h-12 w-2/3 rounded bg-tint dark:bg-surfaceAlt" />
          <div className="h-5 w-1/2 rounded bg-tint dark:bg-surfaceAlt" />
          <div className="h-12 w-48 rounded bg-primary/30" />
        </div>
      </div>
    );
  }

  return (
    <PageTransition>
      {/* HERO SECTION — Availability Badge + Role Animation + Orbital Floating Chips */}
      <section className="relative overflow-hidden bg-white transition-colors duration-300 dark:bg-night">
        {/* Subtle ambient gradient blobs */}
        <motion.div
          animate={{ x: [0, 20, 0], y: [0, -14, 0] }}
          transition={{ duration: 10, repeat: Infinity, ease: 'easeInOut' }}
          className="pointer-events-none absolute -right-28 top-10 h-80 w-80 rounded-full bg-secondary/10 blur-3xl dark:bg-secondary/15"
        />
        <motion.div
          animate={{ x: [0, -16, 0], y: [0, 18, 0] }}
          transition={{ duration: 12, repeat: Infinity, ease: 'easeInOut' }}
          className="pointer-events-none absolute -left-24 bottom-0 h-72 w-72 rounded-full bg-primary/10 blur-3xl dark:bg-primary/15"
        />

        <div className="relative mx-auto max-w-[1152px] px-5 pb-12 pt-10 sm:px-8 sm:pb-16 sm:pt-16 lg:px-14">
          <div className="flex flex-col-reverse items-center gap-12 lg:flex-row lg:items-center lg:justify-between">
            {/* Left Copy */}
            <motion.div
              initial={{ opacity: 0, y: 26 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
              className="flex flex-col items-center text-center lg:max-w-[580px] lg:items-start lg:text-left"
            >
              {/* Availability badge */}
              <motion.div
                initial={{ opacity: 0, y: -10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.12 }}
                className="mb-5 inline-flex items-center gap-2 rounded-full border border-emerald-500/30 bg-emerald-50 px-3.5 py-1.5 text-[12px] font-bold uppercase tracking-[0.12em] text-emerald-700 dark:border-emerald-400/30 dark:bg-emerald-500/10 dark:text-emerald-300"
              >
                <span className="relative flex h-2.5 w-2.5">
                  <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-75" />
                  <span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-emerald-500" />
                </span>
                Open to Opportunities
              </motion.div>

              <h1 className="text-[36px] font-black leading-[1.18] tracking-tight text-dark dark:text-white sm:text-[52px]">
                {profile?.greeting || 'Hi, I am Rahul Patel,'}
              </h1>
              <h2 className="mt-2 text-[24px] font-bold sm:text-[32px]">
                <RoleTypewriter roles={roles} />
              </h2>

              <p className="mt-5 max-w-[530px] text-[16px] leading-[1.7] text-dark/85 dark:text-slate-300">
                {profile?.bio}
              </p>

              {/* CTAs */}
              <div className="mt-8 flex flex-wrap items-center justify-center gap-3.5 lg:justify-start">
                <motion.button
                  type="button"
                  onClick={() => {
                    const el = document.getElementById('works-preview');
                    if (el) el.scrollIntoView({ behavior: 'smooth' });
                  }}
                  whileHover={{ y: -2, scale: 1.02 }}
                  whileTap={{ scale: 0.97 }}
                  className="btn-primary h-[48px] rounded-lg px-6 text-[16px] shadow-glow"
                >
                  <span>Explore Projects</span>
                  <FaArrowRight className="h-3.5 w-3.5" />
                </motion.button>

                <motion.a
                  href={profile?.resumeUrl || '/api/public/resume'}
                  download
                  whileHover={{ y: -2, scale: 1.02 }}
                  whileTap={{ scale: 0.97 }}
                  className="btn-outline h-[48px] rounded-lg px-6 text-[16px]"
                >
                  <FaDownload className="h-3.5 w-3.5 text-secondary" />
                  <span>Download Resume</span>
                </motion.a>
              </div>

              {/* Quick Social Links */}
              <div className="mt-7 flex items-center gap-4 text-dark/80 dark:text-slate-300">
                {[
                  { Icon: FaGithub, href: profile?.socials?.github || 'https://github.com', label: 'GitHub' },
                  { Icon: FaLinkedin, href: profile?.socials?.linkedin || 'https://linkedin.com', label: 'LinkedIn' },
                  { Icon: FaEnvelope, href: `mailto:${profile?.email || 'rahul27303@gmail.com'}`, label: 'Email' },
                ].map(({ Icon, href, label }) => (
                  <motion.a
                    key={label}
                    href={href}
                    target={href.startsWith('http') ? '_blank' : undefined}
                    rel={href.startsWith('http') ? 'noreferrer' : undefined}
                    aria-label={label}
                    whileHover={{ y: -3, scale: 1.12 }}
                    className="flex h-10 w-10 items-center justify-center rounded-full border border-divider/80 bg-white text-[18px] shadow-sm transition hover:border-primary hover:text-primary dark:border-white/15 dark:bg-surface dark:hover:border-primary"
                  >
                    <Icon />
                  </motion.a>
                ))}
              </div>
            </motion.div>

            {/* Right Orbital Visual */}
            <motion.div
              initial={{ opacity: 0, scale: 0.86 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.6, delay: 0.1, ease: [0.22, 1, 0.36, 1] }}
              className="relative flex h-[280px] w-[280px] shrink-0 items-center justify-center sm:h-[340px] sm:w-[340px]"
            >
              {/* Outer rotating orbit ring */}
              <motion.div
                animate={{ rotate: 360 }}
                transition={{ duration: 28, repeat: Infinity, ease: 'linear' }}
                className="absolute inset-0 rounded-full border border-dashed border-secondary/35 dark:border-secondary/45"
              />
              {/* Inner counter-rotating ring */}
              <motion.div
                animate={{ rotate: -360 }}
                transition={{ duration: 20, repeat: Infinity, ease: 'linear' }}
                className="absolute inset-5 rounded-full border border-primary/25 dark:border-primary/35"
              />
              {/* Soft halo circle */}
              <div className="absolute h-[200px] w-[200px] rounded-full bg-tint dark:bg-surfaceAlt sm:h-[238px] sm:w-[238px]" />

              {/* Avatar or Initials Monogram when photo is removed */}
              <motion.div
                whileHover={{ scale: 1.04 }}
                className="relative z-10 flex h-[186px] w-[186px] items-center justify-center overflow-hidden rounded-full border-4 border-white bg-gradient-to-br from-dark via-badge to-secondary/90 shadow-soft dark:border-surface sm:h-[224px] sm:w-[224px]"
              >
                {profile?.avatarUrl ? (
                  <img
                    src={profile.avatarUrl}
                    alt={profile?.name || 'Rahul Patel'}
                    className="h-full w-full object-cover object-top"
                  />
                ) : (
                  <div className="flex flex-col items-center justify-center text-white">
                    <span className="text-[64px] font-black leading-none tracking-tight sm:text-[78px]">
                      {(profile?.name || 'Rahul Patel')
                        .split(' ')
                        .map((w) => w[0])
                        .join('')
                        .slice(0, 2)
                        .toUpperCase()}
                    </span>
                    <span className="mt-1.5 text-[11px] font-semibold uppercase tracking-[0.22em] text-tint/90">
                      {profile?.role || 'Web Dev'}
                    </span>
                  </div>
                )}
              </motion.div>

              {/* Floating Domain Chips */}
              <motion.div
                animate={{ y: [0, -8, 0] }}
                transition={{ duration: 3.6, repeat: Infinity, ease: 'easeInOut' }}
                className="absolute -left-2 top-8 z-20 flex items-center gap-1.5 rounded-full border border-divider/70 bg-white px-3 py-1.5 text-[12px] font-bold text-dark shadow-soft dark:border-white/15 dark:bg-surface dark:text-white sm:-left-6"
              >
                <FaCode className="text-primary" />
                React.js
              </motion.div>

              <motion.div
                animate={{ y: [0, 8, 0] }}
                transition={{ duration: 4.1, repeat: Infinity, ease: 'easeInOut', delay: 0.4 }}
                className="absolute -right-2 top-16 z-20 flex items-center gap-1.5 rounded-full border border-divider/70 bg-white px-3 py-1.5 text-[12px] font-bold text-dark shadow-soft dark:border-white/15 dark:bg-surface dark:text-white sm:-right-8"
              >
                <HiOutlineSparkles className="text-secondary" />
                Tailwind CSS
              </motion.div>

              <motion.div
                animate={{ y: [0, -7, 0] }}
                transition={{ duration: 4.5, repeat: Infinity, ease: 'easeInOut', delay: 0.9 }}
                className="absolute -bottom-1 left-1/2 z-20 flex -translate-x-1/2 items-center gap-1.5 whitespace-nowrap rounded-full border border-divider/70 bg-white px-3.5 py-1.5 text-[12px] font-bold text-dark shadow-soft dark:border-white/15 dark:bg-surface dark:text-white"
              >
                <FaDatabase className="text-secondary" />
                Node &amp; MongoDB
              </motion.div>
            </motion.div>
          </div>

          {/* Bottom Hero Bar */}
          <div className="mt-14 flex flex-col items-center justify-between gap-3 border-t border-divider/60 pt-5 text-[12px] font-semibold uppercase tracking-[0.14em] text-light dark:border-white/10 dark:text-slate-400 sm:flex-row">
            <span>
              {profile?.address?.trim()
                ? `Based in ${profile.address.split('–')[0].trim()}`
                : profile?.role || 'Web Developer'}
            </span>
            <motion.button
              type="button"
              onClick={() => document.getElementById('about')?.scrollIntoView({ behavior: 'smooth' })}
              animate={{ y: [0, 4, 0] }}
              transition={{ duration: 1.8, repeat: Infinity, ease: 'easeInOut' }}
              className="inline-flex items-center gap-2 text-secondary transition hover:text-primary"
            >
              Scroll to explore <FaArrowDown className="h-3 w-3" />
            </motion.button>
          </div>
        </div>
      </section>

      {/* 01 / ABOUT & STATS SECTION */}
      <section id="about" className="scroll-mt-20 bg-tint/70 py-16 transition-colors duration-300 dark:bg-surface/70">
        <div className="mx-auto max-w-[1152px] px-5 sm:px-8 lg:px-14">
          <div className="grid grid-cols-1 gap-10 lg:grid-cols-12 lg:items-start">
            <motion.div
              initial={{ opacity: 0, x: -20 }}
              whileInView={{ opacity: 1, x: 0 }}
              viewport={{ once: true, amount: 0.25 }}
              transition={{ duration: 0.45 }}
              className="lg:col-span-5"
            >
              <span className="section-eyebrow">01 / About</span>
              <h2 className="mt-2 text-[32px] font-black leading-tight text-dark dark:text-white sm:text-[38px]">
                A little about <span className="text-primary">me.</span>
              </h2>
              <p className="mt-4 text-[17px] font-medium leading-relaxed text-dark/90 dark:text-slate-200">
                {profile?.aboutHeadline ||
                  'Building clean, responsive, and user-focused web applications with modern React and MERN stack fundamentals.'}
              </p>
            </motion.div>

            <motion.div
              initial={{ opacity: 0, x: 20 }}
              whileInView={{ opacity: 1, x: 0 }}
              viewport={{ once: true, amount: 0.25 }}
              transition={{ duration: 0.45 }}
              className="lg:col-span-7"
            >
              <p className="text-[15.5px] leading-[1.75] text-dark/85 dark:text-slate-300">
                {profile?.aboutText || profile?.bio}
              </p>

              {/* 2x2 Quick Fact Grid (automatically hides empty optional fields) */}
              <div className="mt-7 grid grid-cols-1 gap-4 sm:grid-cols-2">
                {[
                  primaryEdu?.degree ? { label: 'Education', value: primaryEdu.degree } : null,
                  primaryEdu?.institution ? { label: 'University / College', value: primaryEdu.institution } : null,
                  profile?.address?.trim() ? { label: 'Location', value: profile.address.trim() } : null,
                  profile?.email?.trim()
                    ? { label: 'Email', value: profile.email.trim(), href: `mailto:${profile.email.trim()}` }
                    : null,
                ]
                  .filter(Boolean)
                  .map((fact) => (
                    <div key={fact.label} className="border-b border-dark/15 pb-3 dark:border-white/15">
                      <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-light dark:text-slate-400">
                        {fact.label}
                      </p>
                      {fact.href ? (
                        <a href={fact.href} className="mt-1 block break-all text-[14.5px] font-semibold text-secondary hover:underline">
                          {fact.value}
                        </a>
                      ) : (
                        <p className="mt-1 text-[14.5px] font-semibold text-dark dark:text-white">{fact.value}</p>
                      )}
                    </div>
                  ))}
              </div>
            </motion.div>
          </div>

          {/* Animated Quick Stats Strip */}
          <div className="mt-12 grid grid-cols-2 gap-4 md:grid-cols-4">
            {stats.map((stat, idx) => (
              <motion.div
                key={stat.label}
                initial={{ opacity: 0, y: 18 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.3 }}
                transition={{ duration: 0.38, delay: idx * 0.06 }}
                whileHover={{ y: -3 }}
                className="rounded-xl border border-divider/70 bg-white p-5 text-center shadow-card dark:border-white/10 dark:bg-surfaceAlt"
              >
                <p className="text-[28px] font-black text-primary sm:text-[32px]">{stat.value}</p>
                <p className="mt-1 text-[13px] font-medium text-light dark:text-slate-300">{stat.label}</p>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* 02 / SELECTED WORK */}
      {featuredWorks.length > 0 && (
        <section id="works-preview" className="scroll-mt-20 py-16">
          <div className="mx-auto max-w-[1152px] px-5 sm:px-8 lg:px-14">
            <div className="mb-8 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
              <div>
                <span className="section-eyebrow">02 / Selected Work</span>
                <h2 className="mt-2 text-[32px] font-black text-dark dark:text-white sm:text-[38px]">
                  Projects I&apos;ve <span className="text-primary">built.</span>
                </h2>
              </div>
              <Link
                to="/works"
                className="inline-flex items-center gap-2 text-[15px] font-semibold text-secondary transition hover:text-primary"
              >
                View all projects <FaArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>

            <div className="space-y-6">
              {featuredWorks.map((project, idx) => (
                <WorkCard key={project.id} project={project} index={idx} />
              ))}
            </div>
          </div>
        </section>
      )}

      {/* 03 / EXPERIENCE & EDUCATION TIMELINE */}
      {(experiences.length > 0 || education.length > 0) && (
        <section id="experience" className="scroll-mt-20 bg-tint/70 py-16 transition-colors duration-300 dark:bg-surface/70">
          <div className="mx-auto max-w-[1152px] px-5 sm:px-8 lg:px-14">
            <span className="section-eyebrow">03 / Journey</span>
            <h2 className="mt-2 text-[32px] font-black text-dark dark:text-white sm:text-[38px]">
              Experience &amp; <span className="text-primary">education.</span>
            </h2>

            <div className="mt-10 grid grid-cols-1 gap-10 lg:grid-cols-12">
              {/* Experience */}
              <div className="lg:col-span-7">
                <div className="mb-5 flex items-center gap-2.5">
                  <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-badge text-white dark:bg-secondary">
                    <FaBriefcase className="h-4 w-4" />
                  </span>
                  <h3 className="text-[20px] font-bold text-dark dark:text-white">Work Experience</h3>
                </div>

                <div className="relative space-y-5 border-l-2 border-secondary/40 pl-6">
                  {experiences.map((exp, idx) => (
                    <motion.article
                      key={exp.id}
                      initial={{ opacity: 0, x: -18 }}
                      whileInView={{ opacity: 1, x: 0 }}
                      viewport={{ once: true, amount: 0.2 }}
                      transition={{ duration: 0.42, delay: idx * 0.08 }}
                      className="relative rounded-2xl border border-divider/70 bg-white p-6 shadow-card dark:border-white/10 dark:bg-surfaceAlt"
                    >
                      <span className="absolute -left-[33px] top-7 h-3.5 w-3.5 rounded-full border-2 border-white bg-primary shadow-glow dark:border-surface" />
                      <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
                        <div>
                          <h4 className="text-[19px] font-bold text-dark dark:text-white">{exp.role}</h4>
                          <p className="text-[14px] font-semibold text-secondary">{exp.company}</p>
                        </div>
                        <span className="inline-flex shrink-0 items-center rounded-full bg-primary/10 px-3 py-1 text-[12px] font-bold text-primary dark:bg-primary/20">
                          {exp.duration} · {exp.period}
                        </span>
                      </div>

                      {Array.isArray(exp.highlights) && exp.highlights.length > 0 && (
                        <ul className="mt-4 space-y-2 text-[14px] leading-relaxed text-dark/90 dark:text-slate-300">
                          {exp.highlights.map((item, hIdx) => (
                            <li key={hIdx} className="flex items-start gap-2.5">
                              <FaCheckCircle className="mt-1 h-3.5 w-3.5 shrink-0 text-secondary" />
                              <span>{item}</span>
                            </li>
                          ))}
                        </ul>
                      )}
                    </motion.article>
                  ))}
                </div>
              </div>

              {/* Education */}
              <div className="lg:col-span-5">
                <div className="mb-5 flex items-center gap-2.5">
                  <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-primary text-white">
                    <FaGraduationCap className="h-4 w-4" />
                  </span>
                  <h3 className="text-[20px] font-bold text-dark dark:text-white">Education</h3>
                </div>

                <div className="relative space-y-4 border-l-2 border-primary/35 pl-6">
                  {education.map((edu, idx) => (
                    <motion.div
                      key={edu.id}
                      initial={{ opacity: 0, x: 18 }}
                      whileInView={{ opacity: 1, x: 0 }}
                      viewport={{ once: true, amount: 0.25 }}
                      transition={{ duration: 0.38, delay: idx * 0.08 }}
                      whileHover={{ x: 4 }}
                      className="relative rounded-2xl border border-divider/70 bg-white p-5 shadow-card dark:border-white/10 dark:bg-surfaceAlt"
                    >
                      <span className="absolute -left-[33px] top-6 h-3.5 w-3.5 rounded-full border-2 border-white bg-secondary shadow dark:border-surface" />
                      <span className="inline-block rounded-full bg-badge px-2.5 py-0.5 text-[11px] font-bold text-white dark:bg-secondary">
                        {edu.yearOrStatus}
                      </span>
                      <h4 className="mt-2 text-[16px] font-bold leading-snug text-dark dark:text-white">
                        {edu.degree}
                      </h4>
                      <p className="mt-1 text-[13px] text-light dark:text-slate-400">{edu.institution}</p>
                    </motion.div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </section>
      )}

      {/* 04 / SKILLS & CAPABILITIES */}
      {skills.length > 0 && (
        <section id="skills" className="scroll-mt-20 py-16">
          <div className="mx-auto max-w-[1152px] px-5 sm:px-8 lg:px-14">
            <div className="flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
              <div>
                <span className="section-eyebrow">04 / Capabilities</span>
                <h2 className="mt-2 text-[32px] font-black text-dark dark:text-white sm:text-[38px]">
                  Skills &amp; <span className="text-primary">expertise.</span>
                </h2>
              </div>

              <div className="flex flex-wrap gap-2">
                {skillCategories.map((cat) => (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setSkillCategory(cat)}
                    className={`relative rounded-full px-3.5 py-1.5 text-[13px] font-medium transition ${skillCategory === cat
                      ? 'text-white'
                      : 'bg-tint text-dark hover:bg-tint/70 dark:bg-surface dark:text-slate-200 dark:hover:bg-surfaceAlt'
                      }`}
                  >
                    {skillCategory === cat && (
                      <motion.span
                        layoutId="skill-filter-pill"
                        className="absolute inset-0 -z-10 rounded-full bg-badge dark:bg-primary"
                        transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                      />
                    )}
                    <span className="relative z-10">{cat}</span>
                  </button>
                ))}
              </div>
            </div>

            <div className="mt-8 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {visibleSkills.map((skill, idx) => {
                const Icon = getSkillIcon(skill.icon);
                return (
                  <motion.div
                    key={skill.id}
                    layout
                    initial={{ opacity: 0, y: 16 }}
                    whileInView={{ opacity: 1, y: 0 }}
                    viewport={{ once: true, amount: 0.15 }}
                    transition={{ duration: 0.32, delay: Math.min(idx * 0.03, 0.24) }}
                    whileHover={{ y: -4 }}
                    className="rounded-xl border border-divider/70 bg-white p-5 shadow-card transition-shadow hover:border-secondary/40 hover:shadow-soft dark:border-white/10 dark:bg-surface"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-center gap-3">
                        <span className="flex h-10 w-10 items-center justify-center rounded-lg bg-tint text-[20px] text-secondary dark:bg-surfaceAlt">
                          <Icon />
                        </span>
                        <div>
                          <h3 className="text-[15px] font-bold text-dark dark:text-white">{skill.name}</h3>
                          <span className="text-[12px] font-medium text-light dark:text-slate-400">
                            {skill.category}
                          </span>
                        </div>
                      </div>
                      <span className="text-[13px] font-bold text-badge dark:text-secondary">{skill.level}%</span>
                    </div>
                    {skill.description && (
                      <p className="mt-3 text-[13px] leading-relaxed text-dark/80 dark:text-slate-300">
                        {skill.description}
                      </p>
                    )}
                    <div className="mt-3.5 h-1.5 w-full overflow-hidden rounded-full bg-tint dark:bg-surfaceAlt">
                      <motion.div
                        initial={{ width: 0 }}
                        whileInView={{ width: `${skill.level}%` }}
                        viewport={{ once: true }}
                        transition={{ duration: 0.78, delay: 0.08, ease: 'easeOut' }}
                        className="h-full rounded-full bg-gradient-to-r from-secondary to-primary"
                      />
                    </div>
                  </motion.div>
                );
              })}
            </div>
          </div>
        </section>
      )}

      {/* 05 / QUICK CONTACT CTA BANNER */}
      <section className="mx-auto max-w-[1152px] px-5 pb-16 pt-4 sm:px-8 lg:px-14">
        <motion.div
          initial={{ opacity: 0, y: 24 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.3 }}
          transition={{ duration: 0.5 }}
          className="relative overflow-hidden rounded-3xl bg-dark p-8 text-white shadow-soft dark:border dark:border-white/10 dark:bg-surface sm:p-12"
        >
          <div className="pointer-events-none absolute -right-16 -top-16 h-64 w-64 rounded-full bg-primary/25 blur-3xl" />
          <div className="pointer-events-none absolute -bottom-20 -left-16 h-64 w-64 rounded-full bg-secondary/25 blur-3xl" />

          <div className="relative flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
            <div className="max-w-xl">
              <span className="text-[12px] font-bold uppercase tracking-[0.18em] text-secondary">
                05 / Get In Touch
              </span>
              <h2 className="mt-2 text-[30px] font-black leading-tight sm:text-[38px]">
                Let&apos;s build something <span className="text-primary">meaningful.</span>
              </h2>
              <p className="mt-3 text-[15.5px] text-white/75">
                Open to internships, junior Web Developer roles, and exciting React.js / MERN projects.
              </p>
              <div className="mt-5 flex flex-wrap gap-4 text-[14px] text-white/85">
                {profile?.email?.trim() && (
                  <a href={`mailto:${profile.email.trim()}`} className="inline-flex items-center gap-2 hover:text-secondary">
                    <FaEnvelope className="text-secondary" />
                    {profile.email.trim()}
                  </a>
                )}
                {profile?.phone?.trim() && (
                  <a href={`tel:${profile.phone.trim()}`} className="inline-flex items-center gap-2 hover:text-secondary">
                    <FaPhoneAlt className="text-primary" />
                    {profile.phone.trim()}
                  </a>
                )}
              </div>
            </div>

            <motion.div whileHover={{ scale: 1.04 }} whileTap={{ scale: 0.96 }}>
              <Link to="/contact" className="btn-primary h-[52px] rounded-xl px-8 text-[17px] shadow-glow">
                Say Hello <FaArrowRight className="h-3.5 w-3.5" />
              </Link>
            </motion.div>
          </div>
        </motion.div>
      </section>
    </PageTransition>
  );
}
