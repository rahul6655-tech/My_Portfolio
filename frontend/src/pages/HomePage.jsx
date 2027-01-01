import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  FaArrowDown,
  FaArrowRight,
  FaBolt,
  FaBriefcase,
  FaCheck,
  FaCheckCircle,
  FaCode,
  FaDatabase,
  FaDownload,
  FaEnvelope,
  FaGraduationCap,
  FaLaptopCode,
  FaLayerGroup,
  FaPaintBrush,
  FaPhoneAlt,
  FaRocket,
  FaServer,
  FaShieldAlt,
  FaTools,
  FaUsers,
} from 'react-icons/fa';
import { usePortfolio } from '../context/PortfolioContext.jsx';
import { getSkillIcon } from '../utils/iconMap.js';
import { getSocialLinks } from '../utils/socialLinks.js';
import {
  DEFAULT_ENGINEERING_PILLARS,
  DEFAULT_HIGHLIGHTS_STRIP,
  DEFAULT_SERVICES,
  DEFAULT_WORKFLOW_STEPS,
  resolveProfileArray,
} from '../utils/portfolioDefaults.js';
import BrandLogo from '../components/BrandLogo.jsx';
import CopyEmailButton from '../components/CopyEmailButton.jsx';
import ProjectQuickViewModal from '../components/ProjectQuickViewModal.jsx';
import { HomeHeroSkeleton } from '../components/SkeletonLoader.jsx';
import WorkCard from '../components/WorkCard.jsx';
import PaginationBar from '../components/PaginationBar.jsx';
import PageTransition from '../components/PageTransition.jsx';
import RoleTypewriter from '../components/RoleTypewriter.jsx';

const CHIP_ICONS = [FaCode, FaBolt, FaDatabase];

// Cohesive brand-palette accents (no ad-hoc indigo/purple/pink)
const PILLAR_ACCENT_STYLES = {
  teal: { border: 'border-l-secondary', iconText: 'text-secondary', Icon: FaLayerGroup },
  coral: { border: 'border-l-primary', iconText: 'text-primary', Icon: FaServer },
  indigo: { border: 'border-l-badge dark:border-l-secondary', iconText: 'text-badge dark:text-secondary', Icon: FaDatabase },
  emerald: { border: 'border-l-emerald-500', iconText: 'text-emerald-600 dark:text-emerald-400', Icon: FaShieldAlt },
};

const SERVICE_ICONS = [FaLaptopCode, FaServer, FaRocket, FaPaintBrush];

function getSkillGroupMeta(category) {
  const lower = String(category || '').toLowerCase();
  if (lower.includes('front')) return { Icon: FaLayerGroup, badge: 'Client & UI' };
  if (lower.includes('back') || lower.includes('api') || lower.includes('server')) {
    return { Icon: FaServer, badge: 'APIs & Logic' };
  }
  if (lower.includes('data') || lower.includes('db') || lower.includes('sql') || lower.includes('mongo')) {
    return { Icon: FaDatabase, badge: 'Data Modeling' };
  }
  if (lower.includes('soft') || lower.includes('people') || lower.includes('team')) {
    return { Icon: FaUsers, badge: 'Collaboration' };
  }
  if (lower.includes('lang') || lower.includes('core')) return { Icon: FaCode, badge: 'Foundations' };
  return { Icon: FaTools, badge: 'Workflow' };
}

export default function HomePage() {
  const { profile, skills, projects, experiences, education, loading } = usePortfolio();
  const [skillCategory, setSkillCategory] = useState('All');
  const [projectPage, setProjectPage] = useState(0);
  const [quickViewProject, setQuickViewProject] = useState(null);
  const worksRef = useRef(null);

  const handleCloseQuickView = useCallback(() => setQuickViewProject(null), []);

  const sections = profile?.sections || {};
  const showHighlights = sections.highlights !== false;
  const showAbout = sections.about !== false;
  const showProjects = sections.projects !== false;
  const showExperience = sections.experience !== false;
  const showEducation = sections.education !== false;
  const showSkills = sections.skills !== false;
  const showServices = sections.services !== false;
  const showWorkflow = sections.workflow !== false;
  const showCta = sections.cta !== false;

  const highlightsStrip = useMemo(
    () =>
      resolveProfileArray(profile?.highlightsStrip, DEFAULT_HIGHLIGHTS_STRIP)
        .map((item) => String(item || '').trim())
        .filter(Boolean),
    [profile?.highlightsStrip],
  );

  const engineeringPillars = useMemo(
    () =>
      resolveProfileArray(profile?.engineeringPillars, DEFAULT_ENGINEERING_PILLARS).filter(
        (p) => p && String(p.title || '').trim(),
      ),
    [profile?.engineeringPillars],
  );

  const services = useMemo(
    () =>
      resolveProfileArray(profile?.services, DEFAULT_SERVICES).filter(
        (s) => s && String(s.title || '').trim(),
      ),
    [profile?.services],
  );

  const workflowSteps = useMemo(
    () =>
      resolveProfileArray(profile?.workflowSteps, DEFAULT_WORKFLOW_STEPS).filter(
        (w) => w && String(w.title || '').trim(),
      ),
    [profile?.workflowSteps],
  );

  const projectsPerPage = Math.max(1, Number(profile?.projectsPerPage) || 3);

  const orderedProjects = useMemo(() => {
    return [...projects].sort((a, b) => {
      if (Boolean(b.featured) !== Boolean(a.featured)) return b.featured ? 1 : -1;
      return (a.order ?? 0) - (b.order ?? 0);
    });
  }, [projects]);

  const projectPageCount = Math.ceil(orderedProjects.length / projectsPerPage);
  const pagedProjects = useMemo(() => {
    const start = projectPage * projectsPerPage;
    return orderedProjects.slice(start, start + projectsPerPage);
  }, [orderedProjects, projectPage, projectsPerPage]);

  useEffect(() => {
    if (projectPage > 0 && projectPage >= projectPageCount) {
      setProjectPage(Math.max(0, projectPageCount - 1));
    }
  }, [projectPage, projectPageCount]);

  const skillGroups = useMemo(() => {
    const map = new Map();
    skills.forEach((skill) => {
      const cat = String(skill.category || 'Other').trim() || 'Other';
      if (!map.has(cat)) map.set(cat, []);
      map.get(cat).push(skill);
    });
    return Array.from(map.entries()).map(([category, items]) => ({ category, items }));
  }, [skills]);

  const skillCategories = useMemo(
    () => ['All', ...skillGroups.map((g) => g.category)],
    [skillGroups],
  );

  useEffect(() => {
    if (!skillCategories.includes(skillCategory)) {
      setSkillCategory('All');
    }
  }, [skillCategories, skillCategory]);

  const visibleSkillGroups = useMemo(() => {
    if (skillCategory === 'All') return skillGroups;
    return skillGroups.filter((g) => g.category === skillCategory);
  }, [skillGroups, skillCategory]);

  const roles = useMemo(() => {
    if (Array.isArray(profile?.typedRoles) && profile.typedRoles.filter(Boolean).length > 0) {
      return profile.typedRoles.filter(Boolean);
    }
    return profile?.role ? [profile.role] : [];
  }, [profile?.typedRoles, profile?.role]);

  const heroChips = useMemo(() => {
    return Array.isArray(profile?.heroChips)
      ? profile.heroChips.map((c) => String(c || '').trim()).filter(Boolean).slice(0, 3)
      : [];
  }, [profile?.heroChips]);

  const socialLinks = useMemo(() => getSocialLinks(profile), [profile]);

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
    return { label: 'Education', value: shortVal };
  }, [primaryEdu?.yearOrStatus]);

  const stats = [
    { label: 'Projects built', value: `${projects.length}+` },
    { label: 'Skills & tools', value: `${skills.length}+` },
    experiences[0]?.duration ? { label: 'Internship', value: experiences[0].duration } : null,
    educationStat,
  ].filter(Boolean);

  const aboutFacts = useMemo(
    () =>
      [
        primaryEdu?.degree ? { label: 'Education', value: primaryEdu.degree } : null,
        primaryEdu?.institution ? { label: 'Institution', value: primaryEdu.institution } : null,
        profile?.address?.trim() ? { label: 'Location', value: profile.address.trim() } : null,
        profile?.email?.trim()
          ? { label: 'Email', value: profile.email.trim(), href: `mailto:${profile.email.trim()}` }
          : null,
      ].filter(Boolean),
    [primaryEdu?.degree, primaryEdu?.institution, profile?.address, profile?.email],
  );

  if (loading && !profile) {
    return <HomeHeroSkeleton />;
  }

  if (!profile) {
    return (
      <div className="mx-auto flex max-w-[1152px] flex-col items-start px-4 py-24 text-left sm:px-8 lg:px-14">
        <BrandLogo size="lg" className="mb-5" />
        <h1 className="text-[24px] font-bold text-dark dark:text-white">Portfolio content is unavailable</h1>
        <p className="mt-2 max-w-md text-[15px] text-light dark:text-slate-400">
          Add your profile, projects, and skills in the Admin panel to display them here.
        </p>
      </div>
    );
  }

  const nextSectionId = showAbout
    ? 'about'
    : showProjects && projects.length > 0
      ? 'works-preview'
      : showExperience || showEducation
        ? 'experience'
        : showSkills && skills.length > 0
          ? 'skills'
          : showServices && services.length > 0
            ? 'services'
            : showWorkflow && workflowSteps.length > 0
              ? 'workflow'
              : null;

  return (
    <PageTransition>
      {/* HERO — Clean flat surface, left-aligned readable copy */}
      <section className="overflow-hidden bg-white transition-colors duration-200 dark:bg-night">
        <div className="mx-auto max-w-[1152px] px-4 pb-12 pt-10 sm:px-8 sm:pb-16 sm:pt-16 lg:px-14">
          <div className="flex flex-col-reverse items-start gap-10 lg:flex-row lg:items-center lg:justify-between lg:gap-12">
            {/* Left Copy */}
            <motion.div
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.36, ease: [0.22, 1, 0.36, 1] }}
              className="flex min-w-0 w-full flex-col items-start text-left lg:max-w-[580px]"
            >
              {profile.availabilityEnabled !== false && profile.availabilityText?.trim() && (
                <div className="mb-5 inline-flex max-w-full items-center gap-2 rounded-full border border-emerald-500/30 bg-emerald-50 px-3.5 py-1.5 text-[11px] font-bold uppercase tracking-[0.12em] text-emerald-700 dark:border-emerald-400/30 dark:bg-emerald-500/10 dark:text-emerald-300 sm:text-[12px]">
                  <span className="relative flex h-2 w-2 shrink-0">
                    <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-75" />
                    <span className="relative inline-flex h-2 w-2 rounded-full bg-emerald-500" />
                  </span>
                  <span className="truncate">{profile.availabilityText}</span>
                </div>
              )}

              <h1 className="break-words text-[32px] font-black leading-[1.16] tracking-tight text-dark dark:text-white min-[380px]:text-[38px] sm:text-[50px]">
                {profile.greeting}
              </h1>

              {roles.length > 0 && (
                <h2 className="mt-2 w-full text-[20px] font-bold min-[380px]:text-[24px] sm:text-[30px]">
                  <RoleTypewriter roles={roles} />
                </h2>
              )}

              <p className="mt-5 max-w-[54ch] text-[15.5px] leading-[1.7] text-dark/85 dark:text-slate-300">
                {profile.bio}
              </p>

              {/* CTAs */}
              <div className="mt-8 flex w-full flex-wrap items-center gap-3 sm:w-auto sm:gap-3.5">
                {showProjects && projects.length > 0 && (
                  <button
                    type="button"
                    onClick={() => worksRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })}
                    className="btn-primary h-[46px] w-full rounded-lg px-6 text-[15px] shadow-glow min-[400px]:w-auto sm:h-[48px] sm:text-[15.5px]"
                  >
                    <span>Explore Projects</span>
                    <FaArrowRight className="h-3.5 w-3.5" />
                  </button>
                )}

                <a
                  href={profile.resumeUrl || '/api/public/resume'}
                  download
                  className="btn-outline h-[46px] w-full rounded-lg px-6 text-[15px] min-[400px]:w-auto sm:h-[48px] sm:text-[15.5px]"
                >
                  <FaDownload className="h-3.5 w-3.5 text-secondary" />
                  <span>Download Resume</span>
                </a>
              </div>

              {/* Social Links + Copy Email */}
              {(socialLinks.length > 0 || profile.email?.trim()) && (
                <div className="mt-8 flex flex-wrap items-center gap-3 text-dark/80 dark:text-slate-300">
                  {socialLinks.map(({ key, Icon, href, label, external }) => (
                    <a
                      key={key}
                      href={href}
                      target={external ? '_blank' : undefined}
                      rel={external ? 'noreferrer' : undefined}
                      aria-label={label}
                      title={label}
                      className="flex h-10 w-10 items-center justify-center rounded-full border border-divider/80 bg-white text-[17px] transition-[transform,border-color,color] duration-200 hover:-translate-y-0.5 hover:border-primary hover:text-primary active:scale-95 dark:border-white/15 dark:bg-surface dark:hover:border-primary"
                    >
                      <Icon />
                    </a>
                  ))}
                  {profile.email?.trim() && <CopyEmailButton email={profile.email} />}
                </div>
              )}
            </motion.div>

            {/* Right Orbital Visual */}
            <motion.div
              initial={{ opacity: 0, scale: 0.94 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.4, delay: 0.05, ease: [0.22, 1, 0.36, 1] }}
              className="relative mx-auto flex h-[244px] w-[244px] shrink-0 items-center justify-center min-[380px]:h-[276px] min-[380px]:w-[276px] sm:h-[332px] sm:w-[332px] lg:mx-0"
            >
              <div
                aria-hidden="true"
                className="animate-orbit-cw absolute inset-0 rounded-full border border-dashed border-secondary/35 dark:border-secondary/45"
              />
              <div
                aria-hidden="true"
                className="animate-orbit-ccw absolute inset-4 rounded-full border border-primary/25 dark:border-primary/35 sm:inset-5"
              />
              <div className="absolute h-[176px] w-[176px] rounded-full bg-tint dark:bg-surfaceAlt min-[380px]:h-[198px] min-[380px]:w-[198px] sm:h-[234px] sm:w-[234px]" />

              <div className="relative z-10 flex h-[164px] w-[164px] items-center justify-center overflow-hidden rounded-full border-4 border-white bg-badge shadow-soft dark:border-surface min-[380px]:h-[184px] min-[380px]:w-[184px] sm:h-[220px] sm:w-[220px]">
                {profile.avatarUrl ? (
                  <img
                    src={profile.avatarUrl}
                    alt={profile.name}
                    decoding="async"
                    fetchPriority="high"
                    className="h-full w-full object-cover object-top"
                  />
                ) : (
                  <div className="flex flex-col items-center justify-center gap-2 px-4 text-center text-white">
                    <BrandLogo profile={profile} size="xl" tone="light" />
                    {profile.role && (
                      <span className="max-w-full truncate text-[10px] font-semibold uppercase tracking-[0.2em] text-tint/90 sm:text-[11px]">
                        {profile.role}
                      </span>
                    )}
                  </div>
                )}
              </div>

              {heroChips[0] && (
                <div className="animate-float-soft absolute left-0 top-5 z-20 flex max-w-[140px] items-center gap-1.5 rounded-full border border-divider/70 bg-white px-2.5 py-1 text-[11px] font-bold text-dark shadow-soft dark:border-white/15 dark:bg-surface dark:text-white sm:-left-5 sm:top-8 sm:max-w-none sm:px-3 sm:py-1.5 sm:text-[12px]">
                  <FaCode className="shrink-0 text-primary" />
                  <span className="truncate">{heroChips[0]}</span>
                </div>
              )}

              {heroChips[1] && (
                <div className="animate-float-soft-alt absolute right-0 top-14 z-20 flex max-w-[145px] items-center gap-1.5 rounded-full border border-divider/70 bg-white px-2.5 py-1 text-[11px] font-bold text-dark shadow-soft dark:border-white/15 dark:bg-surface dark:text-white sm:-right-7 sm:top-16 sm:max-w-none sm:px-3 sm:py-1.5 sm:text-[12px]">
                  {(() => {
                    const Icon = CHIP_ICONS[1];
                    return <Icon className="shrink-0 text-secondary" />;
                  })()}
                  <span className="truncate">{heroChips[1]}</span>
                </div>
              )}

              {heroChips[2] && (
                <div className="animate-float-soft-center absolute -bottom-1 left-1/2 z-20 flex max-w-[210px] items-center gap-1.5 whitespace-nowrap rounded-full border border-divider/70 bg-white px-3 py-1 text-[11px] font-bold text-dark shadow-soft dark:border-white/15 dark:bg-surface dark:text-white sm:max-w-none sm:px-3.5 sm:py-1.5 sm:text-[12px]">
                  {(() => {
                    const Icon = CHIP_ICONS[2];
                    return <Icon className="shrink-0 text-secondary" />;
                  })()}
                  <span className="truncate">{heroChips[2]}</span>
                </div>
              )}
            </motion.div>
          </div>

          <div className="mt-12 flex flex-col items-start justify-between gap-3 border-t border-divider/60 pt-5 text-[11.5px] font-semibold uppercase tracking-[0.14em] text-slate-500 dark:border-white/10 dark:text-slate-400 sm:flex-row sm:items-center sm:text-[12px]">
            <span>
              {profile.address?.trim()
                ? `Based in ${profile.address.split('–')[0].trim()}`
                : profile.role}
            </span>
            {nextSectionId && (
              <button
                type="button"
                onClick={() => document.getElementById(nextSectionId)?.scrollIntoView({ behavior: 'smooth' })}
                className="inline-flex items-center gap-2 text-secondary transition hover:text-primary"
              >
                Scroll to explore <FaArrowDown className="h-3 w-3" />
              </button>
            )}
          </div>
        </div>
      </section>

      {/* HIGHLIGHTS STRIP — Clean borderless hairline list (no nested pill cards) */}
      {showHighlights && highlightsStrip.length > 0 && (
        <section
          aria-label="Key highlights"
          className="border-y border-divider/70 bg-tint/45 py-5 dark:border-white/10 dark:bg-surface/40"
        >
          <div className="mx-auto grid max-w-[1152px] grid-cols-1 gap-3 px-4 sm:grid-cols-2 sm:gap-4 sm:px-8 lg:grid-cols-4 lg:px-14">
            {highlightsStrip.map((highlight, idx) => (
              <div
                key={`${highlight}-${idx}`}
                className="flex items-start gap-2.5 text-left text-[13.5px] font-medium leading-snug text-dark/90 dark:text-slate-200"
              >
                <FaCheck className="mt-1 h-3 w-3 shrink-0 text-secondary" />
                <span className="break-words">{highlight}</span>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* 01 / ABOUT ME — Open divider layout (no card-inside-card clutter) */}
      {showAbout && (
        <section id="about" className="scroll-mt-20 bg-tint/60 py-16 transition-colors duration-200 dark:bg-surface/60 sm:py-20">
          <div className="mx-auto max-w-[1152px] px-4 sm:px-8 lg:px-14">
            <div className="grid grid-cols-1 gap-10 lg:grid-cols-12 lg:items-start lg:gap-12">
              <div className={engineeringPillars.length > 0 ? 'lg:col-span-6' : 'lg:col-span-12'}>
                <span className="section-eyebrow">01 / About</span>
                <h2 className="mt-2 text-[28px] font-black tracking-tight text-dark dark:text-white sm:text-[36px]">
                  About me
                </h2>
                {profile.aboutHeadline && (
                  <p className="mt-4 text-[16.5px] font-semibold leading-relaxed text-dark/90 dark:text-slate-200">
                    {profile.aboutHeadline}
                  </p>
                )}

                <p className="mt-4 text-[15px] leading-[1.75] text-dark/85 dark:text-slate-300">
                  {profile.aboutText || profile.bio}
                </p>

                {aboutFacts.length > 0 && (
                  <dl className="mt-8 grid grid-cols-1 gap-x-6 gap-y-4 sm:grid-cols-2">
                    {aboutFacts.map((fact, idx) => {
                      const spanFull = aboutFacts.length % 2 === 1 && idx === aboutFacts.length - 1;
                      return (
                        <div
                          key={fact.label}
                          className={`border-b border-dark/15 pb-3 dark:border-white/15 ${
                            spanFull ? 'sm:col-span-2' : ''
                          }`}
                        >
                          <dt className="text-[11px] font-bold uppercase tracking-[0.14em] text-slate-500 dark:text-slate-400">
                            {fact.label}
                          </dt>
                          <dd className="mt-1">
                            {fact.href ? (
                              <a href={fact.href} className="break-all text-[14.5px] font-semibold text-secondary hover:underline">
                                {fact.value}
                              </a>
                            ) : (
                              <span className="break-words text-[14.5px] font-semibold text-dark dark:text-white">
                                {fact.value}
                              </span>
                            )}
                          </dd>
                        </div>
                      );
                    })}
                  </dl>
                )}
              </div>

              {engineeringPillars.length > 0 && (
                <div className="lg:col-span-6">
                  <p className="mb-5 text-[11.5px] font-bold uppercase tracking-[0.16em] text-slate-500 dark:text-slate-400">
                    Core strengths
                  </p>
                  <div className="divide-y divide-divider/80 dark:divide-white/10">
                    {engineeringPillars.map((pillar, idx) => {
                      const accent = PILLAR_ACCENT_STYLES[pillar.accent] || PILLAR_ACCENT_STYLES.teal;
                      const PillarIcon = accent.Icon;
                      return (
                        <div
                          key={`${pillar.title}-${idx}`}
                          className={`flex items-start gap-4 border-l-2 py-4 pl-4 first:pt-1 last:pb-1 ${accent.border}`}
                        >
                          <PillarIcon className={`mt-1 h-4 w-4 shrink-0 ${accent.iconText}`} />
                          <div className="min-w-0 text-left">
                            <h3 className="break-words text-[16px] font-bold text-dark dark:text-white">
                              {pillar.title}
                            </h3>
                            {pillar.description && (
                              <p className="mt-1 break-words text-[14px] leading-relaxed text-dark/80 dark:text-slate-300">
                                {pillar.description}
                              </p>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>

            {/* Clean open metric bar instead of 4 boxy cards */}
            {stats.length > 0 && (
              <div className="mt-12 grid grid-cols-2 gap-6 border-t border-dark/15 pt-8 dark:border-white/15 md:grid-cols-4">
                {stats.map((stat) => (
                  <div key={stat.label} className="text-left">
                    <p className="break-words text-[26px] font-black leading-none text-primary sm:text-[32px]">
                      {stat.value}
                    </p>
                    <p className="mt-2 text-[13px] font-semibold text-slate-600 dark:text-slate-300">
                      {stat.label}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </div>
        </section>
      )}

      {/* 02 / SELECTED PROJECTS — Open divider list */}
      {showProjects && orderedProjects.length > 0 && (
        <section id="works-preview" ref={worksRef} className="scroll-mt-20 py-16 sm:py-20">
          <div className="mx-auto max-w-[1152px] px-4 sm:px-8 lg:px-14">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
              <div className="text-left">
                <span className="section-eyebrow">02 / Work</span>
                <h2 className="mt-2 text-[28px] font-black tracking-tight text-dark dark:text-white sm:text-[36px]">
                  Selected projects
                </h2>
              </div>
              <Link
                to="/works"
                className="inline-flex items-center gap-2 text-[14.5px] font-semibold text-secondary transition hover:text-primary"
              >
                View all projects <FaArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>

            <div className="mt-10 space-y-6">
              {pagedProjects.map((project) => (
                <WorkCard
                  key={project.id}
                  project={project}
                  onQuickView={setQuickViewProject}
                />
              ))}
            </div>

            <PaginationBar
              pageCount={projectPageCount}
              currentPage={projectPage}
              onPageChange={(selected) => {
                setProjectPage(selected);
                worksRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
              }}
              totalItems={orderedProjects.length}
              itemsPerPage={projectsPerPage}
              itemLabel="projects"
            />
          </div>
        </section>
      )}

      {/* 03 / EXPERIENCE & EDUCATION */}
      {((showExperience && experiences.length > 0) || (showEducation && education.length > 0)) && (
        <section id="experience" className="scroll-mt-20 bg-tint/60 py-16 transition-colors duration-200 dark:bg-surface/60 sm:py-20">
          <div className="mx-auto max-w-[1152px] px-4 sm:px-8 lg:px-14">
            <span className="section-eyebrow">03 / Journey</span>
            <h2 className="mt-2 text-[28px] font-black tracking-tight text-dark dark:text-white sm:text-[36px]">
              Experience &amp; education
            </h2>

            <div className="mt-10 grid grid-cols-1 gap-10 lg:grid-cols-12 lg:items-start lg:gap-12">
              {showExperience && experiences.length > 0 && (
                <div className={showEducation && education.length > 0 ? 'lg:col-span-7' : 'lg:col-span-12'}>
                  <div className="mb-6 flex items-center gap-2.5">
                    <FaBriefcase className="h-4 w-4 shrink-0 text-secondary" />
                    <h3 className="text-[18px] font-bold text-dark dark:text-white">Work experience</h3>
                  </div>

                  <div className="space-y-6 border-l-2 border-secondary/35 pl-5 sm:pl-6">
                    {experiences.map((exp) => (
                      <article key={exp.id} className="relative text-left">
                        <span className="absolute -left-[27px] top-1.5 h-3 w-3 rounded-full border-2 border-white bg-primary dark:border-surface sm:-left-[31px]" />
                        <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
                          <div className="min-w-0">
                            <h4 className="break-words text-[18.5px] font-bold text-dark dark:text-white">{exp.role}</h4>
                            <p className="break-words text-[14px] font-semibold text-secondary">{exp.company}</p>
                          </div>
                          <span className="inline-flex w-fit shrink-0 items-center rounded-full bg-white px-3 py-1 text-[12px] font-bold text-badge dark:bg-surfaceAlt dark:text-slate-200">
                            {exp.duration} · {exp.period}
                          </span>
                        </div>

                        {Array.isArray(exp.highlights) && exp.highlights.length > 0 && (
                          <ul className="mt-4 space-y-2.5 text-[14px] leading-relaxed text-dark/90 dark:text-slate-300">
                            {exp.highlights.map((item, hIdx) => (
                              <li key={hIdx} className="flex items-start gap-2.5">
                                <FaCheckCircle className="mt-1 h-3.5 w-3.5 shrink-0 text-secondary" />
                                <span className="break-words">{item}</span>
                              </li>
                            ))}
                          </ul>
                        )}
                      </article>
                    ))}
                  </div>
                </div>
              )}

              {showEducation && education.length > 0 && (
                <div className={showExperience && experiences.length > 0 ? 'lg:sticky lg:top-24 lg:col-span-5' : 'lg:col-span-12'}>
                  <div className="mb-6 flex items-center gap-2.5">
                    <FaGraduationCap className="h-5 w-5 shrink-0 text-primary" />
                    <h3 className="text-[18px] font-bold text-dark dark:text-white">Education</h3>
                  </div>

                  <div className="divide-y divide-divider/80 border-t border-divider/80 dark:divide-white/10 dark:border-white/10">
                    {education.map((edu) => (
                      <div key={edu.id} className="py-5 text-left">
                        <span className="inline-block rounded-full bg-badge px-2.5 py-0.5 text-[11px] font-bold text-white dark:bg-secondary">
                          {edu.yearOrStatus}
                        </span>
                        <h4 className="mt-2.5 break-words text-[16px] font-bold leading-snug text-dark dark:text-white">
                          {edu.degree}
                        </h4>
                        <p className="mt-1 break-words text-[13.5px] font-medium text-slate-600 dark:text-slate-400">
                          {edu.institution}
                        </p>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>
        </section>
      )}

      {/* 04 / TECHNICAL SKILLS — Clean 2-col groups (NO nested inner boxes) */}
      {showSkills && skills.length > 0 && (
        <section id="skills" className="scroll-mt-20 py-16 sm:py-20">
          <div className="mx-auto max-w-[1152px] px-4 sm:px-8 lg:px-14">
            <div className="flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
              <div className="shrink-0 text-left">
                <span className="section-eyebrow">04 / Skills</span>
                <h2 className="mt-2 text-[28px] font-black tracking-tight text-dark dark:text-white sm:text-[36px]">
                  Technical skills
                </h2>
              </div>

              <div className="flex flex-wrap gap-2 lg:justify-end" role="group" aria-label="Filter skills by category">
                {skillCategories.map((cat) => {
                  const isActive = skillCategory === cat;
                  return (
                    <button
                      key={cat}
                      type="button"
                      onClick={() => setSkillCategory(cat)}
                      aria-pressed={isActive}
                      className={`relative isolate overflow-hidden whitespace-nowrap rounded-full px-3.5 py-1.5 text-[13px] font-semibold transition active:scale-[0.97] ${
                        isActive
                          ? 'text-white'
                          : 'border border-divider/80 bg-white text-dark hover:border-secondary hover:text-secondary dark:border-white/15 dark:bg-surface dark:text-slate-200 dark:hover:border-secondary'
                      }`}
                    >
                      {isActive && (
                        <motion.span
                          layoutId="skill-filter-pill"
                          className="absolute inset-0 z-0 rounded-full bg-badge dark:bg-primary"
                          transition={{ type: 'spring', stiffness: 460, damping: 36 }}
                        />
                      )}
                      <span className="relative z-10">{cat}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className={`mt-10 grid grid-cols-1 gap-10 ${visibleSkillGroups.length > 1 ? 'lg:grid-cols-2 lg:gap-x-12 lg:gap-y-12' : ''}`}>
              {visibleSkillGroups.map((group) => {
                const meta = getSkillGroupMeta(group.category);
                const GroupIcon = meta.Icon;
                return (
                  <div
                    key={group.category}
                    className="border-t border-divider/80 pt-6 text-left dark:border-white/15"
                  >
                    <div className="flex flex-wrap items-baseline justify-between gap-2 pb-5">
                      <div className="flex items-center gap-2.5">
                        <GroupIcon className="h-4 w-4 shrink-0 text-secondary" />
                        <h3 className="text-[19px] font-bold text-dark dark:text-white">
                          {group.category}
                        </h3>
                      </div>
                      <span className="text-[12px] font-semibold text-slate-500 dark:text-slate-400">
                        {group.items.length} {group.items.length === 1 ? 'item' : 'items'} · {meta.badge}
                      </span>
                    </div>

                    <ul className="grid grid-cols-1 gap-x-6 gap-y-4 sm:grid-cols-2">
                      {group.items.map((skill) => {
                        const SkillIcon = getSkillIcon(skill.icon);
                        return (
                          <li key={skill.id} className="flex items-start gap-3">
                            <SkillIcon className="mt-1 h-4 w-4 shrink-0 text-secondary" />
                            <div className="min-w-0">
                              <h4 className="break-words text-[14.5px] font-bold leading-snug text-dark dark:text-white">
                                {skill.name}
                              </h4>
                              {skill.description && (
                                <p className="mt-0.5 break-words text-[12.5px] leading-snug text-slate-600 dark:text-slate-400">
                                  {skill.description}
                                </p>
                              )}
                            </div>
                          </li>
                        );
                      })}
                    </ul>
                  </div>
                );
              })}
            </div>
          </div>
        </section>
      )}

      {/* 05 / CAPABILITIES — Clean 2×2 hairline-separated grid */}
      {showServices && services.length > 0 && (
        <section id="services" className="scroll-mt-20 bg-tint/60 py-16 transition-colors duration-200 dark:bg-surface/60 sm:py-20">
          <div className="mx-auto max-w-[1152px] px-4 sm:px-8 lg:px-14">
            <div className="max-w-xl text-left">
              <span className="section-eyebrow">05 / Capabilities</span>
              <h2 className="mt-2 text-[28px] font-black tracking-tight text-dark dark:text-white sm:text-[36px]">
                Capabilities
              </h2>
              <p className="mt-2 text-[15px] leading-relaxed text-dark/80 dark:text-slate-300">
                Practical full-stack development focused on clean UI, dependable APIs, and responsive polish.
              </p>
            </div>

            <div className="mt-10 grid grid-cols-1 gap-x-10 gap-y-10 md:grid-cols-2">
              {services.map((service, idx) => {
                const ServiceIcon = SERVICE_ICONS[idx % SERVICE_ICONS.length];
                const stepNum = String(idx + 1).padStart(2, '0');
                const deliverables = Array.isArray(service.deliverables)
                  ? service.deliverables.map((d) => String(d || '').trim()).filter(Boolean)
                  : [];

                return (
                  <article
                    key={`${service.title}-${idx}`}
                    className="flex h-full flex-col border-t border-dark/15 pt-6 text-left dark:border-white/15"
                  >
                    <div className="flex items-center justify-between gap-3">
                      <span className="inline-flex items-center gap-2 text-[12px] font-bold uppercase tracking-[0.14em] text-secondary">
                        <span>{stepNum}</span>
                        <ServiceIcon className="h-3.5 w-3.5" />
                      </span>
                      {service.tag && (
                        <span className="text-[11.5px] font-bold uppercase tracking-[0.12em] text-primary">
                          {service.tag}
                        </span>
                      )}
                    </div>

                    <h3 className="mt-3 break-words text-[20px] font-bold text-dark dark:text-white">
                      {service.title}
                    </h3>

                    {service.target && (
                      <p className="mt-1 text-[13px] font-medium text-slate-500 dark:text-slate-400">
                        Best for: {service.target}
                      </p>
                    )}

                    {service.description && (
                      <p className="mt-3 break-words text-[14.5px] leading-relaxed text-dark/80 dark:text-slate-300">
                        {service.description}
                      </p>
                    )}

                    {deliverables.length > 0 && (
                      <ul className="mt-4 grid grid-cols-1 gap-1.5 sm:grid-cols-2">
                        {deliverables.map((item, dIdx) => (
                          <li
                            key={`${item}-${dIdx}`}
                            className="flex items-start gap-2 text-[13px] font-medium text-dark/85 dark:text-slate-200"
                          >
                            <FaCheck className="mt-1 h-2.5 w-2.5 shrink-0 text-secondary" />
                            <span className="break-words">{item}</span>
                          </li>
                        ))}
                      </ul>
                    )}

                    <div className="mt-auto pt-5">
                      <Link
                        to="/contact"
                        className="group inline-flex items-center gap-1.5 text-[13.5px] font-bold text-secondary transition-colors hover:text-primary"
                      >
                        Discuss requirements <FaArrowRight className="h-3 w-3 transition-transform group-hover:translate-x-0.5" />
                      </Link>
                    </div>
                  </article>
                );
              })}
            </div>
          </div>
        </section>
      )}

      {/* 06 / HOW I WORK — Open horizontal 5-step track (left-aligned, no boxed cards) */}
      {showWorkflow && workflowSteps.length > 0 && (
        <section id="workflow" className="scroll-mt-20 py-16 sm:py-20">
          <div className="mx-auto max-w-[1152px] px-4 sm:px-8 lg:px-14">
            <div className="max-w-xl text-left">
              <span className="section-eyebrow">06 / Process</span>
              <h2 className="mt-2 text-[28px] font-black tracking-tight text-dark dark:text-white sm:text-[36px]">
                How I work
              </h2>
              <p className="mt-2 text-[15px] leading-relaxed text-dark/80 dark:text-slate-300">
                A clear, repeatable workflow from discovery to live deployment.
              </p>
            </div>

            <div className="relative mt-10">
              {/* Crisp solid horizontal connector line on desktop */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute left-5 right-5 top-[19px] hidden h-px bg-divider dark:bg-white/15 lg:block"
              />

              <div className="grid grid-cols-1 gap-8 sm:grid-cols-2 lg:grid-cols-5 lg:gap-6">
                {workflowSteps.map((step, idx) => {
                  const phaseNum = String(idx + 1).padStart(2, '0');
                  return (
                    <div key={`${step.title}-${idx}`} className="relative flex flex-col items-start text-left">
                      <span className="relative z-10 flex h-10 w-10 shrink-0 items-center justify-center rounded-full border-2 border-secondary bg-white text-[13px] font-black text-secondary dark:bg-night">
                        {phaseNum}
                      </span>
                      <span className="mt-4 text-[11px] font-bold uppercase tracking-[0.14em] text-slate-500 dark:text-slate-400">
                        Phase {phaseNum}
                      </span>
                      <h3 className="mt-1 break-words text-[16px] font-bold leading-snug text-dark dark:text-white">
                        {step.title}
                      </h3>
                      {step.description && (
                        <p className="mt-2 break-words text-[13.5px] leading-relaxed text-dark/80 dark:text-slate-300">
                          {step.description}
                        </p>
                      )}
                      {step.deliverable && (
                        <p className="mt-3 inline-flex items-center gap-1.5 text-[12px] font-semibold text-emerald-600 dark:text-emerald-400">
                          <FaCheckCircle className="h-3 w-3 shrink-0" />
                          <span>{step.deliverable}</span>
                        </p>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </section>
      )}

      {/* CTA BANNER — Clean solid dark navy surface (removed dual blur blobs) */}
      {showCta && profile.ctaTitle?.trim() && (
        <section className="mx-auto max-w-[1152px] px-4 pb-16 pt-2 sm:px-8 sm:pb-20 lg:px-14">
          <div className="rounded-2xl border border-transparent bg-dark p-6 text-left text-white dark:border-white/10 dark:bg-surface sm:p-10 lg:p-12">
            <div className="flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
              <div className="max-w-xl min-w-0">
                {profile.ctaEyebrow && (
                  <span className="text-[11.5px] font-bold uppercase tracking-[0.18em] text-secondary">
                    {profile.ctaEyebrow}
                  </span>
                )}
                <h2 className="mt-2 break-words text-[26px] font-black leading-tight tracking-tight sm:text-[36px]">
                  {profile.ctaTitle}
                </h2>
                {profile.ctaSubtitle && (
                  <p className="mt-3 text-[15px] text-white/80">
                    {profile.ctaSubtitle}
                  </p>
                )}
                <div className="mt-5 flex flex-wrap gap-x-6 gap-y-2.5 text-[14px] text-white/90">
                  {profile.email?.trim() && (
                    <a href={`mailto:${profile.email.trim()}`} className="inline-flex min-w-0 items-center gap-2 break-all transition hover:text-secondary">
                      <FaEnvelope className="shrink-0 text-secondary" />
                      <span>{profile.email.trim()}</span>
                    </a>
                  )}
                  {profile.phone?.trim() && (
                    <a href={`tel:${profile.phone.trim()}`} className="inline-flex items-center gap-2 transition hover:text-secondary">
                      <FaPhoneAlt className="shrink-0 text-primary" />
                      <span>{profile.phone.trim()}</span>
                    </a>
                  )}
                </div>
              </div>

              <div className="w-full sm:w-auto">
                <Link
                  to="/contact"
                  className="btn-primary h-[48px] w-full rounded-xl px-8 text-[15.5px] sm:h-[52px] sm:w-auto"
                >
                  {profile.ctaButtonText || 'Say Hello'} <FaArrowRight className="h-3.5 w-3.5" />
                </Link>
              </div>
            </div>
          </div>
        </section>
      )}

      <ProjectQuickViewModal
        project={quickViewProject}
        onClose={handleCloseQuickView}
      />
    </PageTransition>
  );
}
