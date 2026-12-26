import { useEffect, useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { FaArrowLeft, FaArrowRight, FaCheckCircle, FaExternalLinkAlt, FaGithub, FaImage } from 'react-icons/fa';
import { publicApi } from '../services/api.js';
import { usePortfolio } from '../context/PortfolioContext.jsx';
import PageTransition from '../components/PageTransition.jsx';

export default function WorkDetailPage() {
  const { id } = useParams();
  const { projects } = usePortfolio();
  const [project, setProject] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [thumbFailed, setThumbFailed] = useState(false);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setThumbFailed(false);
    publicApi
      .getProject(id)
      .then((data) => {
        if (active) {
          setProject(data);
          setError(null);
        }
      })
      .catch((err) => {
        if (active) setError(err.message || 'Project not found');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [id]);

  const { prevProject, nextProject } = useMemo(() => {
    if (!projects.length || !project) return { prevProject: null, nextProject: null };
    const idx = projects.findIndex((p) => String(p.id) === String(project.id));
    if (idx === -1) return { prevProject: null, nextProject: null };
    return {
      prevProject: idx > 0 ? projects[idx - 1] : null,
      nextProject: idx < projects.length - 1 ? projects[idx + 1] : null,
    };
  }, [projects, project]);

  const stackItems = useMemo(
    () =>
      String(project?.techStack || '')
        .split(',')
        .map((t) => t.trim())
        .filter(Boolean),
    [project?.techStack],
  );

  // Avoid repeating identical techStack text directly above pill badges
  const showDistinctDetailCat = useMemo(() => {
    const detail = String(project?.detailCategory || project?.category || '').trim();
    if (!detail) return false;
    if (stackItems.length === 0) return true;
    return detail.toLowerCase() !== stackItems.join(', ').toLowerCase();
  }, [project?.detailCategory, project?.category, stackItems]);

  if (loading) {
    return (
      <div className="mx-auto max-w-[860px] px-4 py-20 sm:px-8">
        <div className="animate-pulse space-y-6">
          <div className="h-12 w-3/4 rounded bg-tint dark:bg-surfaceAlt" />
          <div className="h-72 rounded-xl bg-tint dark:bg-surfaceAlt sm:h-80" />
        </div>
      </div>
    );
  }

  if (error || !project) {
    return (
      <div className="mx-auto max-w-[860px] px-4 py-24 text-center sm:px-8">
        <h1 className="text-[26px] font-bold text-dark dark:text-white sm:text-[30px]">Project not found</h1>
        <p className="mt-2 text-light">{error}</p>
        <Link to="/works" className="btn-primary mt-6 rounded-lg">
          <FaArrowLeft className="h-4 w-4" /> Back to Works
        </Link>
      </div>
    );
  }

  return (
    <PageTransition>
      <article className="mx-auto max-w-[880px] px-4 pb-16 pt-8 sm:px-8 sm:pt-12">
        <Link
          to="/works"
          className="inline-flex items-center gap-2 text-[14px] font-medium text-secondary transition hover:text-primary"
        >
          <FaArrowLeft className="h-3.5 w-3.5" /> All works
        </Link>

        <h1 className="mt-5 break-words text-[26px] font-black leading-[1.24] text-dark dark:text-white sm:text-[36px]">
          {project.headline || project.title}
        </h1>

        <div className="mt-4 flex flex-wrap items-center gap-2.5 sm:gap-3">
          <span className="inline-flex h-[26px] items-center rounded-full bg-primary px-3.5 text-[14px] font-black text-white">
            {project.year}
          </span>
          {showDistinctDetailCat && (
            <span className="text-[15px] font-medium text-slate-600 dark:text-slate-300">
              {project.detailCategory || project.category}
            </span>
          )}
          {stackItems.map((tech) => (
            <span
              key={tech}
              className="rounded-full bg-tint px-3 py-1 text-[12.5px] font-semibold text-badge dark:bg-surfaceAlt dark:text-secondary"
            >
              {tech}
            </span>
          ))}
        </div>

        <p className="mt-5 break-words text-[15.5px] leading-[1.7] text-dark/90 dark:text-slate-300 sm:text-[16px]">
          {project.summary}
        </p>

        {(project.liveUrl || project.repoUrl) && (
          <div className="mt-5 flex flex-wrap gap-3">
            {project.liveUrl && (
              <a href={project.liveUrl} target="_blank" rel="noreferrer" className="btn-dark text-[14px]">
                <FaExternalLinkAlt className="h-3.5 w-3.5" /> Live Preview
              </a>
            )}
            {project.repoUrl && (
              <a href={project.repoUrl} target="_blank" rel="noreferrer" className="btn-outline">
                <FaGithub className="h-4 w-4" /> Source Code
              </a>
            )}
          </div>
        )}

        <div className="mt-7 overflow-hidden rounded-2xl border border-divider/60 bg-tint/60 shadow-soft dark:border-white/10 dark:bg-surface">
          {project.thumbnailUrl && !thumbFailed ? (
            <img
              src={project.thumbnailUrl}
              alt={project.title}
              decoding="async"
              onError={() => setThumbFailed(true)}
              className="max-h-[400px] w-full object-cover"
            />
          ) : (
            <div className="flex h-60 w-full flex-col items-center justify-center gap-2 text-light">
              <FaImage className="h-10 w-10 opacity-50" />
              <span className="text-[12px] font-semibold uppercase tracking-wider">Preview unavailable</span>
            </div>
          )}
        </div>

        {Array.isArray(project.highlights) && project.highlights.length > 0 && (
          <section className="mt-9 rounded-2xl border border-divider/70 bg-tint/50 p-5 dark:border-white/10 dark:bg-surface sm:p-6">
            <h2 className="text-[19px] font-bold text-dark dark:text-white sm:text-[20px]">
              Key Features &amp; Contributions
            </h2>
            <ul className="mt-4 space-y-2.5 text-[14.5px] leading-relaxed text-dark/90 dark:text-slate-300 sm:text-[15px]">
              {project.highlights.map((item, idx) => (
                <li key={idx} className="flex items-start gap-2.5">
                  <FaCheckCircle className="mt-1 h-4 w-4 shrink-0 text-secondary" />
                  <span className="break-words">{item}</span>
                </li>
              ))}
            </ul>
          </section>
        )}

        {Array.isArray(project.contentBlocks) && project.contentBlocks.length > 0 && (
          <div className="mt-10 space-y-9">
            {project.contentBlocks.map((block, idx) => (
              <section key={idx}>
                {block.heading && (
                  <h2 className="break-words text-[22px] font-bold text-dark dark:text-white sm:text-[26px]">
                    {block.heading}
                  </h2>
                )}
                {block.subheading && (
                  <h3 className="mt-1 text-[16.5px] font-medium text-secondary sm:text-[20px]">
                    {block.subheading}
                  </h3>
                )}
                {block.body && (
                  <p className="mt-3 break-words text-[15.5px] leading-[1.7] text-dark/90 dark:text-slate-300 sm:text-[16px]">
                    {block.body}
                  </p>
                )}
                {block.imageUrl && (
                  <div className="mt-5 overflow-hidden rounded-2xl border border-divider/60 bg-tint/60 shadow-card dark:border-white/10 dark:bg-surface">
                    <img
                      src={block.imageUrl}
                      alt={block.heading || project.title}
                      loading="lazy"
                      decoding="async"
                      className="max-h-[420px] w-full object-cover"
                    />
                  </div>
                )}
              </section>
            ))}
          </div>
        )}

        {/* Previous / Next Project Navigation */}
        {(prevProject || nextProject) && (
          <nav
            aria-label="Adjacent projects"
            className="mt-12 grid grid-cols-1 gap-4 border-t border-divider/70 pt-8 dark:border-white/10 sm:grid-cols-2"
          >
            {prevProject ? (
              <Link
                to={`/works/${prevProject.id}`}
                className="group flex flex-col gap-1 rounded-xl border border-divider/70 bg-white p-4 transition hover:border-secondary dark:border-white/10 dark:bg-surface"
              >
                <span className="inline-flex items-center gap-1.5 text-[11.5px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  <FaArrowLeft className="h-2.5 w-2.5 transition-transform group-hover:-translate-x-0.5" /> Previous Project
                </span>
                <span className="text-[15px] font-bold text-dark group-hover:text-primary dark:text-white">
                  {prevProject.title}
                </span>
              </Link>
            ) : (
              <div className="hidden sm:block" />
            )}

            {nextProject && (
              <Link
                to={`/works/${nextProject.id}`}
                className="group flex flex-col items-end gap-1 rounded-xl border border-divider/70 bg-white p-4 text-right transition hover:border-secondary dark:border-white/10 dark:bg-surface"
              >
                <span className="inline-flex items-center gap-1.5 text-[11.5px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  Next Project <FaArrowRight className="h-2.5 w-2.5 transition-transform group-hover:translate-x-0.5" />
                </span>
                <span className="text-[15px] font-bold text-dark group-hover:text-primary dark:text-white">
                  {nextProject.title}
                </span>
              </Link>
            )}
          </nav>
        )}
      </article>
    </PageTransition>
  );
}
