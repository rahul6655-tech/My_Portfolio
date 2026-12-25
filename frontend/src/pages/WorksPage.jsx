import { useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import { usePortfolio } from '../context/PortfolioContext.jsx';
import WorkCard from '../components/WorkCard.jsx';
import PageTransition from '../components/PageTransition.jsx';

export default function WorksPage() {
  const { projects, loading } = usePortfolio();
  const [filter, setFilter] = useState('All');

  const categories = useMemo(() => {
    const tokens = new Set(['All']);
    projects.forEach((p) => {
      String(p.category || '')
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean)
        .forEach((s) => tokens.add(s));
    });
    return Array.from(tokens);
  }, [projects]);

  const filtered = useMemo(() => {
    if (filter === 'All') return projects;
    return projects.filter((p) =>
      String(p.category || '')
        .toLowerCase()
        .includes(filter.toLowerCase()),
    );
  }, [projects, filter]);

  return (
    <PageTransition>
      <section className="mx-auto max-w-[1152px] px-5 pb-16 pt-8 sm:px-8 sm:pt-14 lg:px-14">
        <div className="flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <span className="section-eyebrow">Selected Work</span>
            <h1 className="mt-1 text-[34px] font-black text-dark dark:text-white sm:text-[44px]">
              My <span className="text-primary">Projects.</span>
            </h1>
          </div>

          <div className="flex flex-wrap gap-2">
            {categories.map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setFilter(cat)}
                className={`relative rounded-full px-3.5 py-1.5 text-[13px] font-medium transition ${
                  filter === cat
                    ? 'text-white'
                    : 'bg-tint text-dark hover:bg-tint/70 dark:bg-surface dark:text-slate-200 dark:hover:bg-surfaceAlt'
                }`}
              >
                {filter === cat && (
                  <motion.span
                    layoutId="work-filter-pill"
                    className="absolute inset-0 -z-10 rounded-full bg-primary"
                    transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                  />
                )}
                <span className="relative z-10">{cat}</span>
              </button>
            ))}
          </div>
        </div>

        <div className="mt-10 space-y-6">
          {loading && projects.length === 0 ? (
            <div className="animate-pulse space-y-6">
              <div className="h-44 rounded-xl bg-tint dark:bg-surfaceAlt" />
              <div className="h-44 rounded-xl bg-tint dark:bg-surfaceAlt" />
            </div>
          ) : filtered.length === 0 ? (
            <p className="rounded-xl bg-tint/60 p-8 text-center text-light dark:bg-surface dark:text-slate-400">
              No projects match this category yet.
            </p>
          ) : (
            filtered.map((project, idx) => (
              <WorkCard key={project.id} project={project} index={idx} />
            ))
          )}
        </div>
      </section>
    </PageTransition>
  );
}
