import { useEffect, useMemo, useRef, useState } from 'react';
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
  FaGraduationCap,
  FaPhoneAlt,
} from 'react-icons/fa';
import { HiOutlineSparkles } from 'react-icons/hi';
import { usePortfolio } from '../context/PortfolioContext.jsx';
import { getSkillIcon } from '../utils/iconMap.js';
import { getSocialLinks } from '../utils/socialLinks.js';
import BrandLogo from '../components/BrandLogo.jsx';
import WorkCard from '../components/WorkCard.jsx';
import PaginationBar from '../components/PaginationBar.jsx';
import PageTransition from '../components/PageTransition.jsx';
import RoleTypewriter from '../components/RoleTypewriter.jsx';

const CHIP_ICONS = [FaCode, HiOutlineSparkles, FaDatabase];

function renderCtaTitle(title) {
  const clean = String(title || '').trim();
  if (!clean) return null;
  const words = clean.split(/\s+/);
  if (words.length <= 1) return <span className="text-primary">{clean}</span>;
  const lastWord = words.pop();
  return (
    <>
      {words.join(' ')} <span className="text-primary">{lastWord}</span>
    </>
  );
}

export default function HomePage() {
  const { profile, skills, projects, experiences, education, loading } = usePortfolio();
  const [skillCategory, setSkillCategory] = useState('All');
  const [projectPage, setProjectPage] = useState(0);
  const worksRef = useRef(null);

  const sections = profile?.sections || {};
  const showAbout = sections.about !== false;
  const showProjects = sections.projects !== false;
  const showExperience = sections.experience !== false;
  const showEducation = sections.education !== false;
  const showSkills = sections.skills !== false;
  const showCta = sections.cta !== false;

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

  const skillCategories = useMemo(() => {
    const unique = Array.from(new Set(skills.map((s) => s.category).filter(Boolean)));
    return ['All', ...unique];
  }, [skills]);

  useEffect(() => {
    if (!skillCategories.includes(skillCategory)) {
      setSkillCategory('All');
    }
  }, [skillCategories, skillCategory]);

  const visibleSkills = useMemo(() => {
    if (skillCategory === 'All') return skills;
    return skills.filter((s) => s.category === skillCategory);
  }, [skills, skillCategory]);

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
    return { label: 'Education Status', value: shortVal };
  }, [primaryEdu?.yearOrStatus]);

  const stats = [
    { label: 'Projects Built', value: `${projects.length}+` },
    { label: 'Skills & Tools', value: `${skills.length}+` },
    experiences[0]?.duration ? { label: 'Internship', value: experiences[0].duration } : null,
    educationStat,
  ].filter(Boolean);

  const aboutFacts = useMemo(
    () =>
      [
        primaryEdu?.degree ? { label: 'Education', value: primaryEdu.degree } : null,
        primaryEdu?.institution ? { label: 'University / College', value: primaryEdu.institution } : null,
        profile?.address?.trim() ? { label: 'Location', value: profile.address.trim() } : null,
        profile?.email?.trim()
          ? { label: 'Email', value: profile.email.trim(), href: `mailto:${profile.email.trim()}` }
          : null,
      ].filter(Boolean),
    [primaryEdu?.degree, primaryEdu?.institution, profile?.address, profile?.email],
  );

  if (loading && !profile) {
    return (
      <div className="mx-auto max-w-[1152px] px-4 py-20 sm:px-8 lg:px-14">
        <div className="animate-pulse space-y-6">
          <div className="h-12 w-2/3 rounded bg-tint dark:bg-surfaceAlt" />
          <div className="h-5 w-1/2 rounded bg-tint dark:bg-surfaceAlt" />
          <div className="h-12 w-48 rounded bg-primary/30" />
        </div>
      </div>
    );
  }

  if (!profile) {
    return (
      <div className="mx-auto flex max-w-[1152px] flex-col items-center px-4 py-24 text-center sm:px-8">
        <BrandLogo size="lg" className="mb-5" />
        <h1 className="text-[24px] font-bold text-dark dark:text-white">Portfolio content is being prepared</h1>
        <p className="mt-2 max-w-md text-[15px] text-light dark:text-slate-400">
          Add your profile, projects, and skills from the backend database to display them here.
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
          : null;

  return (
    <PageTransition>
      {/* HERO SECTION — Lightweight static radial ambience + GPU-only CSS orbital animations */}
      <section className="relative overflow-hidden bg-white transition-colors duration-200 dark:bg-night">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-24 top-0 h-[420px] w-[420px] rounded-full bg-[radial-gradient(circle,rgba(0,168,204,0.12)_0%,transparent_70%)] dark:bg-[radial-gradient(circle,rgba(0,168,204,0.18)_0%,transparent_70%)]"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -left-24 bottom-0 h-[360px] w-[360px] rounded-full bg-[radial-gradient(circle,rgba(255,100,100,0.09)_0%,transparent_70%)] dark:bg-[radial-gradient(circle,rgba(255,100,100,0.14)_0%,transparent_70%)]"
        />

        <div className="relative mx-auto max-w-[1152px] px-4 pb-12 pt-8 sm:px-8 sm:pb-16 sm:pt-14 lg:px-14">
          <div className="flex flex-col-reverse items-center gap-10 lg:flex-row lg:items-center lg:justify-between lg:gap-12">
            {/* Left Copy */}
            <motion.div
              initial={{ opacity: 0, y: 18 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.42, ease: [0.22, 1, 0.36, 1] }}
              className="flex min-w-0 w-full flex-col items-center text-center lg:max-w-[580px] lg:items-start lg:text-left"
            >
              {profile.availabilityEnabled !== false && profile.availabilityText?.trim() && (
                <div className="mb-5 inline-flex max-w-full items-center gap-2 rounded-full border border-emerald-500/30 bg-emerald-50 px-3.5 py-1.5 text-[11px] font-bold uppercase tracking-[0.12em] text-emerald-700 dark:border-emerald-400/30 dark:bg-emerald-500/10 dark:text-emerald-300 sm:text-[12px]">
                  <span className="relative flex h-2.5 w-2.5 shrink-0">
                    <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-75" />
                    <span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-emerald-500" />
                  </span>
                  <span className="truncate">{profile.availabilityText}</span>
                </div>
              )}

              <h1 className="break-words text-[30px] font-black leading-[1.18] tracking-tight text-dark dark:text-white min-[380px]:text-[36px] sm:text-[50px]">
                {profile.greeting}
              </h1>

              {roles.length > 0 && (
                <h2 className="mt-2 w-full text-[20px] font-bold min-[380px]:text-[24px] sm:text-[32px]">
                  <RoleTypewriter roles={roles} />
                </h2>
              )}

              <p className="mt-5 max-w-[530px] text-[15px] leading-[1.7] text-dark/85 dark:text-slate-300 sm:text-[16px]">
                {profile.bio}
              </p>

              {/* CTAs */}
              <div className="mt-7 flex w-full flex-wrap items-center justify-center gap-3 sm:mt-8 sm:w-auto sm:gap-3.5 lg:justify-start">
                {showProjects && projects.length > 0 && (
                  <button
                    type="button"
                    onClick={() => worksRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })}
                    className="btn-primary h-[46px] w-full rounded-lg px-6 text-[15px] shadow-glow transition-transform duration-200 hover:-translate-y-0.5 min-[400px]:w-auto sm:h-[48px] sm:text-[16px]"
                  >
                    <span>Explore Projects</span>
                    <FaArrowRight className="h-3.5 w-3.5" />
                  </button>
                )}

                <a
                  href={profile.resumeUrl || '/api/public/resume'}
                  download
                  className="btn-outline h-[46px] w-full rounded-lg px-6 text-[15px] transition-transform duration-200 hover:-translate-y-0.5 min-[400px]:w-auto sm:h-[48px] sm:text-[16px]"
                >
                  <FaDownload className="h-3.5 w-3.5 text-secondary" />
                  <span>Download Resume</span>
                </a>
              </div>

              {/* Unified Social Links */}
              {socialLinks.length > 0 && (
                <div className="mt-7 flex flex-wrap items-center justify-center gap-3 text-dark/80 dark:text-slate-300 sm:gap-3.5 lg:justify-start">
                  {socialLinks.map(({ key, Icon, href, label, external }) => (
                    <a
                      key={key}
                      href={href}
                      target={external ? '_blank' : undefined}
                      rel={external ? 'noreferrer' : undefined}
                      aria-label={label}
                      title={label}
                      className="flex h-10 w-10 items-center justify-center rounded-full border border-divider/80 bg-white text-[18px] shadow-sm transition-[transform,border-color,color] duration-200 hover:-translate-y-1 hover:border-primary hover:text-primary dark:border-white/15 dark:bg-surface dark:hover:border-primary"
                    >
                      <Icon />
                    </a>
                  ))}
                </div>
              )}
            </motion.div>

            {/* Right Orbital Visual — Pure CSS GPU Keyframes */}
            <motion.div
              initial={{ opacity: 0, scale: 0.92 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.45, delay: 0.06, ease: [0.22, 1, 0.36, 1] }}
              className="relative flex h-[244px] w-[244px] shrink-0 items-center justify-center min-[380px]:h-[276px] min-[380px]:w-[276px] sm:h-[340px] sm:w-[340px]"
            >
              <div
                aria-hidden="true"
                className="animate-orbit-cw absolute inset-0 rounded-full border border-dashed border-secondary/35 dark:border-secondary/45"
              />
              <div
                aria-hidden="true"
                className="animate-orbit-ccw absolute inset-4 rounded-full border border-primary/25 dark:border-primary/35 sm:inset-5"
              />
              <div className="absolute h-[176px] w-[176px] rounded-full bg-tint dark:bg-surfaceAlt min-[380px]:h-[198px] min-[380px]:w-[198px] sm:h-[238px] sm:w-[238px]" />

              <div className="relative z-10 flex h-[164px] w-[164px] items-center justify-center overflow-hidden rounded-full border-4 border-white bg-gradient-to-br from-[#19223B] via-badge to-[#007D9C] shadow-soft transition-transform duration-300 hover:scale-[1.03] dark:border-surface min-[380px]:h-[184px] min-[380px]:w-[184px] sm:h-[224px] sm:w-[224px]">
                {profile.avatarUrl ? (
                  <img
                    src={profile.avatarUrl}
                    alt={profile.name}
                    decoding="async"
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
                <div className="animate-float-soft absolute left-0 top-5 z-20 flex max-w-[140px] items-center gap-1.5 rounded-full border border-divider/70 bg-white px-2.5 py-1 text-[11px] font-bold text-dark shadow-soft dark:border-white/15 dark:bg-surface dark:text-white sm:-left-6 sm:top-8 sm:max-w-none sm:px-3 sm:py-1.5 sm:text-[12px]">
                  <FaCode className="shrink-0 text-primary" />
                  <span className="truncate">{heroChips[0]}</span>
                </div>
              )}

              {heroChips[1] && (
                <div className="animate-float-soft-alt absolute right-0 top-14 z-20 flex max-w-[145px] items-center gap-1.5 rounded-full border border-divider/70 bg-white px-2.5 py-1 text-[11px] font-bold text-dark shadow-soft dark:border-white/15 dark:bg-surface dark:text-white sm:-right-8 sm:top-16 sm:max-w-none sm:px-3 sm:py-1.5 sm:text-[12px]">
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

          <div className="mt-12 flex flex-col items-center justify-between gap-3 border-t border-divider/60 pt-5 text-center text-[11px] font-semibold uppercase tracking-[0.14em] text-slate-500 dark:border-white/10 dark:text-slate-400 sm:mt-14 sm:flex-row sm:text-left sm:text-[12px]">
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
                Scroll to explore <FaArrowDown className="h-3 w-3 animate-bounce" />
              </button>
            )}
          </div>
        </div>
      </section>

      {/* 01 / ABOUT & STATS */}
      {showAbout && (
        <section id="about" className="scroll-mt-20 bg-tint/70 py-14 transition-colors duration-200 dark:bg-surface/70 sm:py-16">
          <div className="mx-auto max-w-[1152px] px-4 sm:px-8 lg:px-14">
            <div className="grid grid-cols-1 gap-9 lg:grid-cols-12 lg:items-start lg:gap-10">
              <div className="lg:col-span-5">
                <span className="section-eyebrow">01 / About</span>
                <h2 className="mt-2 text-[28px] font-black leading-tight text-dark dark:text-white sm:text-[38px]">
                  A little about <span className="text-primary">me.</span>
                </h2>
                {profile.aboutHeadline && (
                  <p className="mt-4 text-[16px] font-medium leading-relaxed text-dark/90 dark:text-slate-200 sm:text-[17px]">
                    {profile.aboutHeadline}
                  </p>
                )}
              </div>

              <div className="lg:col-span-7">
                <p className="text-[15px] leading-[1.75] text-dark/85 dark:text-slate-300 sm:text-[15.5px]">
                  {profile.aboutText || profile.bio}
                </p>

                {aboutFacts.length > 0 && (
                  <div className="mt-7 grid grid-cols-1 gap-4 sm:grid-cols-2">
                    {aboutFacts.map((fact, idx) => {
                      const spanFull = aboutFacts.length % 2 === 1 && idx === aboutFacts.length - 1;
                      return (
                        <div
                          key={fact.label}
                          className={`border-b border-dark/15 pb-3 dark:border-white/15 ${
                            spanFull ? 'sm:col-span-2' : ''
                          }`}
                        >
                          <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-slate-500 dark:text-slate-400">
                            {fact.label}
                          </p>
                          {fact.href ? (
                            <a href={fact.href} className="mt-1 block break-all text-[14.5px] font-semibold text-secondary hover:underline">
                              {fact.value}
                            </a>
                          ) : (
                            <p className="mt-1 break-words text-[14.5px] font-semibold text-dark dark:text-white">{fact.value}</p>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>

            {stats.length > 0 && (
              <div className="mt-10 grid grid-cols-2 gap-3.5 sm:mt-12 sm:gap-4 md:grid-cols-4">
                {stats.map((stat) => (
                  <div
                    key={stat.label}
                    className="rounded-xl border border-divider/70 bg-white p-4 text-center shadow-card transition-transform duration-200 hover:-translate-y-1 dark:border-white/10 dark:bg-surfaceAlt sm:p-5"
                  >
                    <p className="break-words text-[21px] font-black leading-tight text-primary sm:text-[28px] lg:text-[32px]">
                      {stat.value}
                    </p>
                    <p className="mt-1.5 text-[12.5px] font-semibold text-slate-600 dark:text-slate-300 sm:text-[13px]">
                      {stat.label}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </div>
        </section>
      )}

      {/* 02 / SELECTED WORK — 3 per page + react-paginate */}
      {showProjects && orderedProjects.length > 0 && (
        <section id="works-preview" ref={worksRef} className="scroll-mt-20 py-14 sm:py-16">
          <div className="mx-auto max-w-[1152px] px-4 sm:px-8 lg:px-14">
            <div className="mb-8 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
              <div>
                <span className="section-eyebrow">02 / Selected Work</span>
                <h2 className="mt-2 text-[28px] font-black text-dark dark:text-white sm:text-[38px]">
                  Projects I&apos;ve <span className="text-primary">built.</span>
                </h2>
              </div>
              <Link
                to="/works"
                className="inline-flex items-center gap-2 text-[14.5px] font-semibold text-secondary transition hover:text-primary sm:text-[15px]"
              >
                View all projects <FaArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>

            <div className="space-y-5">
              {pagedProjects.map((project) => (
                <WorkCard key={project.id} project={project} />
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

      {/* 03 / EXPERIENCE & EDUCATION — sticky Education column eliminates empty void */}
      {((showExperience && experiences.length > 0) || (showEducation && education.length > 0)) && (
        <section id="experience" className="scroll-mt-20 bg-tint/70 py-14 transition-colors duration-200 dark:bg-surface/70 sm:py-16">
          <div className="mx-auto max-w-[1152px] px-4 sm:px-8 lg:px-14">
            <span className="section-eyebrow">03 / Journey</span>
            <h2 className="mt-2 text-[28px] font-black text-dark dark:text-white sm:text-[38px]">
              Experience &amp; <span className="text-primary">education.</span>
            </h2>

            <div className="mt-9 grid grid-cols-1 gap-9 lg:mt-10 lg:grid-cols-12 lg:items-start lg:gap-10">
              {showExperience && experiences.length > 0 && (
                <div className={showEducation && education.length > 0 ? 'lg:col-span-7' : 'lg:col-span-12'}>
                  <div className="mb-5 flex items-center gap-2.5">
                    <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-badge text-white dark:bg-secondary">
                      <FaBriefcase className="h-4 w-4" />
                    </span>
                    <h3 className="text-[19px] font-bold text-dark dark:text-white sm:text-[20px]">Work Experience</h3>
                  </div>

                  <div className={`space-y-5 ${experiences.length > 1 ? 'relative border-l-2 border-secondary/40 pl-5 sm:pl-6' : ''}`}>
                    {experiences.map((exp) => (
                      <article
                        key={exp.id}
                        className="relative rounded-2xl border border-divider/70 bg-white p-5 shadow-card dark:border-white/10 dark:bg-surfaceAlt sm:p-6"
                      >
                        {experiences.length > 1 && (
                          <span className="absolute -left-[29px] top-7 h-3.5 w-3.5 rounded-full border-2 border-white bg-primary shadow-glow dark:border-surface sm:-left-[33px]" />
                        )}
                        <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
                          <div className="min-w-0">
                            <h4 className="break-words text-[18px] font-bold text-dark dark:text-white sm:text-[19px]">{exp.role}</h4>
                            <p className="break-words text-[13.5px] font-semibold text-secondary sm:text-[14px]">{exp.company}</p>
                          </div>
                          <span className="inline-flex w-fit shrink-0 items-center rounded-full bg-primary/10 px-3 py-1 text-[11.5px] font-bold text-primary dark:bg-primary/20 sm:text-[12px]">
                            {exp.duration} · {exp.period}
                          </span>
                        </div>

                        {Array.isArray(exp.highlights) && exp.highlights.length > 0 && (
                          <ul className="mt-4 space-y-2.5 text-[13.5px] leading-relaxed text-dark/90 dark:text-slate-300 sm:text-[14px]">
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
                  <div className="mb-5 flex items-center gap-2.5">
                    <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-primary text-white">
                      <FaGraduationCap className="h-4 w-4" />
                    </span>
                    <h3 className="text-[19px] font-bold text-dark dark:text-white sm:text-[20px]">Education</h3>
                  </div>

                  <div className={`space-y-4 ${education.length > 1 ? 'relative border-l-2 border-primary/35 pl-5 sm:pl-6' : ''}`}>
                    {education.map((edu) => (
                      <div
                        key={edu.id}
                        className="relative rounded-2xl border border-divider/70 bg-white p-5 shadow-card transition-transform duration-200 hover:translate-x-1 dark:border-white/10 dark:bg-surfaceAlt"
                      >
                        {education.length > 1 && (
                          <span className="absolute -left-[29px] top-6 h-3.5 w-3.5 rounded-full border-2 border-white bg-secondary shadow dark:border-surface sm:-left-[33px]" />
                        )}
                        <span className="inline-block rounded-full bg-badge px-2.5 py-0.5 text-[11px] font-bold text-white dark:bg-secondary">
                          {edu.yearOrStatus}
                        </span>
                        <h4 className="mt-2 break-words text-[15.5px] font-bold leading-snug text-dark dark:text-white sm:text-[16px]">
                          {edu.degree}
                        </h4>
                        <p className="mt-1 break-words text-[13px] font-medium text-slate-600 dark:text-slate-400">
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

      {/* 04 / SKILLS & EXPERTISE — zero layout thrash, GPU scaleX bars */}
      {showSkills && skills.length > 0 && (
        <section id="skills" className="scroll-mt-20 py-14 sm:py-16">
          <div className="mx-auto max-w-[1152px] px-4 sm:px-8 lg:px-14">
            <div className="flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
              <div className="shrink-0">
                <span className="section-eyebrow">04 / Capabilities</span>
                <h2 className="mt-2 text-[28px] font-black text-dark dark:text-white sm:text-[38px]">
                  Skills &amp; <span className="text-primary">expertise.</span>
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
                      className={`relative isolate overflow-hidden whitespace-nowrap rounded-full px-3.5 py-1.5 text-[13px] font-semibold transition ${
                        isActive
                          ? 'text-white shadow-sm'
                          : 'border border-divider/70 bg-tint/80 text-dark hover:border-secondary/50 hover:bg-tint dark:border-white/10 dark:bg-surface dark:text-slate-200 dark:hover:bg-surfaceAlt'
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

            <div className="mt-8 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {visibleSkills.map((skill) => {
                const Icon = getSkillIcon(skill.icon);
                return (
                  <div
                    key={skill.id}
                    className="rounded-xl border border-divider/70 bg-white p-5 shadow-card transition-[transform,border-color,box-shadow] duration-200 hover:-translate-y-1 hover:border-secondary/40 hover:shadow-soft dark:border-white/10 dark:bg-surface"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex min-w-0 items-center gap-3">
                        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-tint text-[20px] text-secondary dark:bg-surfaceAlt">
                          <Icon />
                        </span>
                        <div className="min-w-0">
                          <h3 className="truncate text-[15px] font-bold text-dark dark:text-white">{skill.name}</h3>
                          <span className="text-[12px] font-medium text-slate-500 dark:text-slate-400">
                            {skill.category}
                          </span>
                        </div>
                      </div>
                      <span className="shrink-0 text-[13px] font-bold text-badge dark:text-secondary">{skill.level}%</span>
                    </div>
                    {skill.description && (
                      <p className="mt-3 text-[13px] leading-relaxed text-dark/80 dark:text-slate-300">
                        {skill.description}
                      </p>
                    )}
                    <div className="mt-3.5 h-1.5 w-full overflow-hidden rounded-full bg-tint dark:bg-surfaceAlt">
                      <motion.div
                        initial={{ scaleX: 0 }}
                        whileInView={{ scaleX: Math.max(0, Math.min(1, (Number(skill.level) || 0) / 100)) }}
                        viewport={{ once: true, amount: 0.08 }}
                        transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
                        style={{ transformOrigin: 'left center' }}
                        className="h-full w-full rounded-full bg-gradient-to-r from-secondary to-primary"
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </section>
      )}

      {/* 05 / DYNAMIC CTA BANNER — radial gradient instead of heavy blur-3xl */}
      {showCta && profile.ctaTitle?.trim() && (
        <section className="mx-auto max-w-[1152px] px-4 pb-16 pt-4 sm:px-8 lg:px-14">
          <div className="relative overflow-hidden rounded-3xl bg-dark p-6 text-white shadow-soft dark:border dark:border-white/10 dark:bg-surface sm:p-10 lg:p-12">
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -right-20 -top-20 h-80 w-80 rounded-full bg-[radial-gradient(circle,rgba(255,100,100,0.28)_0%,transparent_70%)]"
            />
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -bottom-24 -left-20 h-80 w-80 rounded-full bg-[radial-gradient(circle,rgba(0,168,204,0.28)_0%,transparent_70%)]"
            />

            <div className="relative flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
              <div className="max-w-xl min-w-0">
                {profile.ctaEyebrow && (
                  <span className="text-[11.5px] font-bold uppercase tracking-[0.18em] text-secondary sm:text-[12px]">
                    {profile.ctaEyebrow}
                  </span>
                )}
                <h2 className="mt-2 break-words text-[26px] font-black leading-tight sm:text-[38px]">
                  {renderCtaTitle(profile.ctaTitle)}
                </h2>
                {profile.ctaSubtitle && (
                  <p className="mt-3 text-[15px] text-white/80 sm:text-[15.5px]">
                    {profile.ctaSubtitle}
                  </p>
                )}
                <div className="mt-5 flex flex-wrap gap-x-5 gap-y-2.5 text-[13.5px] text-white/90 sm:text-[14px]">
                  {profile.email?.trim() && (
                    <a href={`mailto:${profile.email.trim()}`} className="inline-flex min-w-0 items-center gap-2 break-all hover:text-secondary">
                      <FaEnvelope className="shrink-0 text-secondary" />
                      <span>{profile.email.trim()}</span>
                    </a>
                  )}
                  {profile.phone?.trim() && (
                    <a href={`tel:${profile.phone.trim()}`} className="inline-flex items-center gap-2 hover:text-secondary">
                      <FaPhoneAlt className="shrink-0 text-primary" />
                      <span>{profile.phone.trim()}</span>
                    </a>
                  )}
                </div>
              </div>

              <div className="w-full sm:w-auto">
                <Link
                  to="/contact"
                  className="btn-primary h-[48px] w-full rounded-xl px-8 text-[16px] shadow-glow transition-transform duration-200 hover:scale-[1.03] sm:h-[52px] sm:w-auto sm:text-[17px]"
                >
                  {profile.ctaButtonText || 'Say Hello'} <FaArrowRight className="h-3.5 w-3.5" />
                </Link>
              </div>
            </div>
          </div>
        </section>
      )}
    </PageTransition>
  );
}
