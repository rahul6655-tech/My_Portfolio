import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { FaArrowUpRightFromSquare } from 'react-icons/fa6';

export default function WorkCard({ project, index = 0, badgeTone = 'navy' }) {
  const stackTags = String(project.techStack || project.category || '')
    .split(',')
    .map((t) => t.trim())
    .filter(Boolean)
    .slice(0, 4);

  return (
    <motion.article
      initial={{ opacity: 0, y: 24 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.18 }}
      transition={{ duration: 0.45, delay: index * 0.07, ease: [0.22, 1, 0.36, 1] }}
      whileHover={{ y: -4 }}
      className="group rounded-2xl border border-divider/70 bg-white p-4 shadow-card transition-all duration-300 hover:border-secondary/40 hover:shadow-soft dark:border-white/10 dark:bg-surface dark:hover:border-secondary/50 sm:p-5"
    >
      <Link
        to={`/works/${project.id}`}
        className="flex flex-col gap-5 sm:flex-row sm:items-start sm:gap-6"
      >
        <div className="w-full shrink-0 overflow-hidden rounded-xl bg-tint dark:bg-surfaceAlt sm:h-[185px] sm:w-[260px]">
          <img
            src={project.thumbnailUrl}
            alt={project.title}
            loading="lazy"
            onError={(e) => {
              e.currentTarget.src = '/images/dashboard.jpg';
            }}
            className="aspect-[260/185] w-full object-cover transition-transform duration-500 ease-out group-hover:scale-105 sm:h-full sm:w-full"
          />
        </div>

        <div className="flex min-w-0 flex-1 flex-col justify-between">
          <div>
            <div className="flex items-start justify-between gap-3">
              <h3 className="text-[23px] font-bold leading-snug text-dark transition-colors group-hover:text-primary dark:text-white sm:text-[27px]">
                {project.title}
              </h3>
              <span className="mt-1 flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-tint text-dark transition-all group-hover:bg-primary group-hover:text-white dark:bg-surfaceAlt dark:text-slate-200">
                <FaArrowUpRightFromSquare className="h-3 w-3" />
              </span>
            </div>

            <div className="mt-2.5 flex flex-wrap items-center gap-4">
              <span
                className={`inline-flex h-[25px] items-center justify-center rounded-full px-3 text-[15px] font-black text-white ${
                  badgeTone === 'coral' ? 'bg-primary' : 'bg-badge dark:bg-secondary'
                }`}
              >
                {project.year}
              </span>
              <span className="text-[15px] text-light dark:text-slate-400 sm:text-[17px]">
                {project.category}
              </span>
            </div>

            <p className="mt-3.5 text-[15px] leading-[1.6] text-dark/90 dark:text-slate-300">
              {project.summary}
            </p>
          </div>

          {stackTags.length > 0 && (
            <div className="mt-4 flex flex-wrap gap-2">
              {stackTags.map((tag) => (
                <span
                  key={tag}
                  className="rounded-full bg-tint px-2.5 py-0.5 text-[12px] font-medium text-badge dark:bg-surfaceAlt dark:text-secondary"
                >
                  {tag}
                </span>
              ))}
            </div>
          )}
        </div>
      </Link>
    </motion.article>
  );
}
