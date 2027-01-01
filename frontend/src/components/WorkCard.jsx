import { memo, useState } from 'react';
import { Link } from 'react-router-dom';
import { FaArrowRight, FaExternalLinkAlt, FaEye, FaGithub } from 'react-icons/fa';
import ProjectFallbackArt from './ProjectFallbackArt.jsx';

function WorkCard({ project, badgeTone = 'navy', onQuickView }) {
  const [imgFailed, setImgFailed] = useState(false);

  const stackTags = String(project.techStack || project.category || '')
    .split(',')
    .map((t) => t.trim())
    .filter(Boolean)
    .slice(0, 4);

  return (
    <article className="group border-b border-divider/70 pb-8 pt-2 transition-colors last:border-b-0 last:pb-0 dark:border-white/10">
      <div className="flex flex-col gap-5 sm:flex-row sm:items-start sm:gap-7">
        <Link
          to={`/works/${project.id}`}
          aria-label={`View ${project.title} details`}
          className="flex aspect-[16/10] w-full shrink-0 items-center justify-center overflow-hidden rounded-xl border border-divider/60 bg-tint/60 transition-[border-color,box-shadow] duration-200 group-hover:border-secondary/60 group-hover:shadow-soft dark:border-white/10 dark:bg-surfaceAlt sm:w-[272px]"
        >
          {project.thumbnailUrl && !imgFailed ? (
            <img
              src={project.thumbnailUrl}
              alt={project.title}
              loading="lazy"
              decoding="async"
              onError={() => setImgFailed(true)}
              className="h-full w-full object-cover transition-transform duration-300 ease-out group-hover:scale-[1.03]"
            />
          ) : (
            <ProjectFallbackArt project={project} />
          )}
        </Link>

        <div className="flex min-w-0 flex-1 flex-col justify-between gap-4 text-left">
          <Link to={`/works/${project.id}`} className="block rounded-lg focus:outline-none">
            <div className="flex items-start justify-between gap-3">
              <h3 className="break-words text-[21px] font-bold leading-snug text-dark transition-colors group-hover:text-primary dark:text-white sm:text-[24px]">
                {project.title}
              </h3>
              <span className="mt-1 flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-tint text-dark transition-colors duration-200 group-hover:bg-primary group-hover:text-white dark:bg-surfaceAlt dark:text-slate-200">
                <FaArrowRight className="h-3 w-3 transition-transform duration-200 group-hover:translate-x-0.5" />
              </span>
            </div>

            <div className="mt-2 flex flex-wrap items-center gap-2.5">
              <span
                className={`inline-flex h-[24px] items-center justify-center rounded-full px-3 text-[12.5px] font-bold text-white ${
                  badgeTone === 'coral' ? 'bg-primary' : 'bg-badge dark:bg-secondary'
                }`}
              >
                {project.year}
              </span>
              <span className="text-[13.5px] font-medium text-slate-500 dark:text-slate-400">
                {project.category}
              </span>
            </div>

            <p className="mt-3 max-w-[66ch] break-words text-[15px] leading-[1.65] text-dark/85 dark:text-slate-300">
              {project.summary}
            </p>
          </Link>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
            <p className="text-[12.5px] font-semibold text-badge dark:text-secondary">
              {stackTags.join(' · ')}
            </p>

            <div className="flex flex-wrap items-center gap-2">
              {onQuickView && (
                <button
                  type="button"
                  onClick={() => onQuickView(project)}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-divider/80 bg-white px-3 py-1.5 text-[12.5px] font-semibold text-dark transition hover:border-secondary hover:text-secondary active:scale-[0.97] dark:border-white/15 dark:bg-surface dark:text-slate-200 dark:hover:border-secondary"
                >
                  <FaEye className="h-3 w-3 text-secondary" />
                  <span>Quick View</span>
                </button>
              )}

              {project.liveUrl && (
                <a
                  href={project.liveUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1.5 rounded-lg bg-dark px-3 py-1.5 text-[12.5px] font-semibold text-white transition hover:bg-badge active:scale-[0.97] dark:bg-secondary dark:hover:bg-[#0094b4]"
                >
                  <FaExternalLinkAlt className="h-2.5 w-2.5" />
                  <span>Live</span>
                </a>
              )}

              {project.repoUrl && (
                <a
                  href={project.repoUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1.5 rounded-lg border border-divider/80 bg-white px-3 py-1.5 text-[12.5px] font-semibold text-dark transition hover:border-dark/50 active:scale-[0.97] dark:border-white/15 dark:bg-surface dark:text-slate-200 dark:hover:border-white/35"
                >
                  <FaGithub className="h-3.5 w-3.5" />
                  <span>Code</span>
                </a>
              )}

              <Link
                to={`/works/${project.id}`}
                className="inline-flex items-center gap-1.5 px-1.5 py-1 text-[13px] font-semibold text-secondary transition-colors hover:text-primary"
              >
                <span>Details</span>
                <FaArrowRight className="h-2.5 w-2.5 transition-transform group-hover:translate-x-0.5" />
              </Link>
            </div>
          </div>
        </div>
      </div>
    </article>
  );
}

export default memo(WorkCard);
