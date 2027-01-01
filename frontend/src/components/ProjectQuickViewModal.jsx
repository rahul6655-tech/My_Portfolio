import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { FaArrowRight, FaCheckCircle, FaExternalLinkAlt, FaGithub, FaTimes } from 'react-icons/fa';
import { useModalLock } from '../hooks/useModalLock.js';
import ArchitectureFlow from './ArchitectureFlow.jsx';
import ProjectFallbackArt from './ProjectFallbackArt.jsx';

export default function ProjectQuickViewModal({ project, onClose }) {
  const [imgFailed, setImgFailed] = useState(false);

  useEffect(() => {
    setImgFailed(false);
  }, [project?.id]);

  useModalLock(Boolean(project), onClose);

  const stackItems = useMemo(
    () =>
      String(project?.techStack || project?.category || '')
        .split(',')
        .map((t) => t.trim())
        .filter(Boolean),
    [project?.techStack, project?.category],
  );

  return (
    <AnimatePresence>
      {project && (
        <motion.div
          key="project-quick-view-backdrop"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.16 }}
          onClick={onClose}
          className="fixed inset-0 z-50 flex items-center justify-center bg-dark/60 p-3 backdrop-blur-sm sm:p-6"
          role="dialog"
          aria-modal="true"
          aria-labelledby="quick-view-title"
        >
          <motion.div
            key="project-quick-view-panel"
            initial={{ opacity: 0, y: 14, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 10, scale: 0.97 }}
            transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
            onClick={(e) => e.stopPropagation()}
            className="flex max-h-[90dvh] w-full max-w-3xl flex-col overflow-hidden rounded-2xl border border-divider/70 bg-white shadow-2xl dark:border-white/15 dark:bg-surface"
          >
            {/* Header */}
            <div className="flex items-start justify-between gap-4 border-b border-divider/70 px-5 py-4 dark:border-white/10 sm:px-6">
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="inline-flex h-[22px] items-center rounded-full bg-badge px-2.5 text-[11.5px] font-bold text-white dark:bg-secondary">
                    {project.year}
                  </span>
                  <span className="truncate text-[12.5px] font-semibold text-secondary">
                    {project.category}
                  </span>
                </div>
                <h2
                  id="quick-view-title"
                  className="mt-1.5 break-words text-[20px] font-bold leading-snug text-dark dark:text-white sm:text-[24px]"
                >
                  {project.headline || project.title}
                </h2>
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label="Close project quick view"
                className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-divider/80 text-dark/80 transition hover:border-primary hover:text-primary active:scale-95 dark:border-white/15 dark:text-slate-200"
              >
                <FaTimes className="h-4 w-4" />
              </button>
            </div>

            {/* Scrollable Body */}
            <div className="thin-scroll flex-1 space-y-6 overflow-y-auto px-5 py-5 sm:px-6">
              <div className="aspect-[16/10] w-full overflow-hidden rounded-xl border border-divider/60 bg-tint/60 dark:border-white/10 dark:bg-surfaceAlt">
                {project.thumbnailUrl && !imgFailed ? (
                  <img
                    src={project.thumbnailUrl}
                    alt={project.title}
                    onError={() => setImgFailed(true)}
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <ProjectFallbackArt project={project} />
                )}
              </div>

              <div>
                <h3 className="text-[11.5px] font-bold uppercase tracking-[0.16em] text-slate-500 dark:text-slate-400">
                  Overview
                </h3>
                <p className="mt-2 break-words text-[14.5px] leading-[1.7] text-dark/90 dark:text-slate-300 sm:text-[15px]">
                  {project.summary}
                </p>
              </div>

              {project.architectureFlow && (
                <ArchitectureFlow flow={project.architectureFlow} compact />
              )}

              {Array.isArray(project.highlights) && project.highlights.length > 0 && (
                <div className="border-t border-divider/60 pt-5 dark:border-white/10">
                  <h3 className="text-[11.5px] font-bold uppercase tracking-[0.16em] text-slate-500 dark:text-slate-400">
                    Key features
                  </h3>
                  <ul className="mt-3 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                    {project.highlights.map((item, idx) => (
                      <li
                        key={idx}
                        className="flex items-start gap-2.5 text-[13.5px] leading-snug text-dark/90 dark:text-slate-200"
                      >
                        <FaCheckCircle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-secondary" />
                        <span className="break-words">{item}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {stackItems.length > 0 && (
                <div className="border-t border-divider/60 pt-5 dark:border-white/10">
                  <h3 className="text-[11.5px] font-bold uppercase tracking-[0.16em] text-slate-500 dark:text-slate-400">
                    Tech stack
                  </h3>
                  <p className="mt-2 text-[13.5px] font-medium text-badge dark:text-secondary">
                    {stackItems.join(' · ')}
                  </p>
                </div>
              )}
            </div>

            {/* Footer */}
            <div className="flex flex-wrap items-center justify-between gap-2.5 border-t border-divider/70 bg-tint/40 px-5 py-3.5 dark:border-white/10 dark:bg-night/60 sm:px-6">
              <div className="flex flex-wrap items-center gap-2">
                {project.liveUrl && (
                  <a
                    href={project.liveUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="btn-dark px-4 py-2 text-[13.5px]"
                  >
                    <FaExternalLinkAlt className="h-3 w-3" /> Live Demo
                  </a>
                )}
                {project.repoUrl && (
                  <a
                    href={project.repoUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="btn-outline px-4 py-2 text-[13.5px]"
                  >
                    <FaGithub className="h-3.5 w-3.5" /> Source Code
                  </a>
                )}
              </div>

              <Link
                to={`/works/${project.id}`}
                onClick={onClose}
                className="btn-primary px-4 py-2 text-[13.5px]"
              >
                <span>Full Case Study</span>
                <FaArrowRight className="h-3 w-3" />
              </Link>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
