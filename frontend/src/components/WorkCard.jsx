import { useState } from 'react';
import { Link } from 'react-router-dom';
import { FaArrowRight, FaImage } from 'react-icons/fa';

export default function WorkCard({ project, badgeTone = 'navy' }) {
  const [imgFailed, setImgFailed] = useState(false);

  const stackTags = String(project.techStack || project.category || '')
    .split(',')
    .map((t) => t.trim())
    .filter(Boolean)
    .slice(0, 4);

  return (
    <article className="group rounded-2xl border border-divider/70 bg-white p-4 shadow-card transition-[transform,border-color,box-shadow] duration-200 hover:-translate-y-1 hover:border-secondary/45 hover:shadow-soft dark:border-white/10 dark:bg-surface dark:hover:border-secondary/50 sm:p-5">
      <Link
        to={`/works/${project.id}`}
        className="flex flex-col gap-5 sm:flex-row sm:items-stretch sm:gap-6"
      >
        <div className="flex aspect-[260/185] w-full shrink-0 items-center justify-center overflow-hidden rounded-xl border border-divider/60 bg-tint/60 dark:border-white/10 dark:bg-surfaceAlt sm:h-[185px] sm:w-[260px]">
          {project.thumbnailUrl && !imgFailed ? (
            <img
              src={project.thumbnailUrl}
              alt={project.title}
              loading="lazy"
              decoding="async"
              onError={() => setImgFailed(true)}
              className="h-full w-full object-cover transition-transform duration-300 ease-out group-hover:scale-105"
            />
          ) : (
            <div className="flex h-full w-full flex-col items-center justify-center gap-2 bg-gradient-to-br from-tint to-slate-200/70 text-light dark:from-surfaceAlt dark:to-night">
              <FaImage className="h-8 w-8 opacity-60" />
              <span className="text-[11px] font-semibold uppercase tracking-wider opacity-70">Preview</span>
            </div>
          )}
        </div>

        <div className="flex min-w-0 flex-1 flex-col justify-between gap-4">
          <div>
            <div className="flex items-start justify-between gap-3">
              <h3 className="break-words text-[20px] font-bold leading-snug text-dark transition-colors group-hover:text-primary dark:text-white sm:text-[26px]">
                {project.title}
              </h3>
              <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-tint text-dark transition-colors duration-200 group-hover:bg-primary group-hover:text-white dark:bg-surfaceAlt dark:text-slate-200">
                <FaArrowRight className="h-3 w-3 transition-transform duration-200 group-hover:translate-x-0.5" />
              </span>
            </div>

            <div className="mt-2 flex flex-wrap items-center gap-2.5 sm:gap-3.5">
              <span
                className={`inline-flex h-[24px] items-center justify-center rounded-full px-3 text-[13.5px] font-black text-white sm:text-[14px] ${
                  badgeTone === 'coral' ? 'bg-primary' : 'bg-badge dark:bg-secondary'
                }`}
              >
                {project.year}
              </span>
              <span className="text-[14px] font-medium text-slate-500 dark:text-slate-400 sm:text-[15.5px]">
                {project.category}
              </span>
            </div>

            <p className="mt-3 max-w-[66ch] break-words text-[14.5px] leading-[1.65] text-dark/85 dark:text-slate-300 sm:text-[15px]">
              {project.summary}
            </p>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
            <div className="flex flex-wrap gap-2">
              {stackTags.map((tag) => (
                <span
                  key={tag}
                  className="rounded-full bg-tint px-2.5 py-0.5 text-[12px] font-semibold text-badge dark:bg-surfaceAlt dark:text-secondary"
                >
                  {tag}
                </span>
              ))}
            </div>
            <span className="inline-flex items-center gap-1.5 text-[13px] font-semibold text-secondary transition-colors group-hover:text-primary">
              View details <FaArrowRight className="h-2.5 w-2.5 transition-transform group-hover:translate-x-0.5" />
            </span>
          </div>
        </div>
      </Link>
    </article>
  );
}
