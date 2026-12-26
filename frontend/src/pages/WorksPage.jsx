import { useEffect, useMemo, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import { usePortfolio } from '../context/PortfolioContext.jsx';
import WorkCard from '../components/WorkCard.jsx';
import PaginationBar from '../components/PaginationBar.jsx';
import PageTransition from '../components/PageTransition.jsx';

export default function WorksPage() {
  const { projects, profile, loading } = usePortfolio();
  const [filter, setFilter] = useState('All');
  const [currentPage, setCurrentPage] = useState(0);
  const topRef = useRef(null);

  const itemsPerPage = Math.max(1, Number(profile?.projectsPerPage) || 3);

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

  useEffect(() => {
    if (!categories.includes(filter)) setFilter('All');
  }, [categories, filter]);

  useEffect(() => {
    setCurrentPage(0);
  }, [filter, itemsPerPage]);

  const filtered = useMemo(() => {
    if (filter === 'All') return projects;
    return projects.filter((p) =>
      String(p.category || '')
        .toLowerCase()
        .includes(filter.toLowerCase()),
    );
  }, [projects, filter]);

  const pageCount = Math.ceil(filtered.length / itemsPerPage);
  const pagedProjects = useMemo(() => {
    const start = currentPage * itemsPerPage;
    return filtered.slice(start, start + itemsPerPage);
  }, [filtered, currentPage, itemsPerPage]);

  const handlePageChange = (selected) => {
    setCurrentPage(selected);
    topRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  return (
    <PageTransition>
      <section ref={topRef} className="mx-auto max-w-[1152px] scroll-mt-20 px-4 pb-16 pt-8 sm:px-8 sm:pt-14 lg:px-14">
        <div className="flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <span className="section-eyebrow">Selected Work</span>
            <h1 className="mt-1 text-[32px] font-black text-dark dark:text-white sm:text-[44px]">
              My <span className="text-primary">Projects.</span>
            </h1>
          </div>

          <div className="flex flex-wrap gap-2" role="group" aria-label="Filter projects by category">
            {categories.map((cat) => {
              const isActive = filter === cat;
              return (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setFilter(cat)}
                  aria-pressed={isActive}
                  className={`relative isolate overflow-hidden rounded-full px-4 py-1.5 text-[13px] font-semibold transition ${
                    isActive
                      ? 'text-white shadow-sm'
                      : 'border border-divider/70 bg-tint/80 text-dark hover:border-secondary/50 hover:bg-tint dark:border-white/10 dark:bg-surface dark:text-slate-200 dark:hover:bg-surfaceAlt'
                  }`}
                >
                  {isActive && (
                    <motion.span
                      layoutId="work-filter-pill"
                      className="absolute inset-0 z-0 rounded-full bg-primary"
                      transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                    />
                  )}
                  <span className="relative z-10">{cat}</span>
                </button>
              );
            })}
          </div>
        </div>

        <div className="mt-10 space-y-6">
          {loading && projects.length === 0 ? (
            <div className="animate-pulse space-y-6">
              <div className="h-44 rounded-xl bg-tint dark:bg-surfaceAlt" />
              <div className="h-44 rounded-xl bg-tint dark:bg-surfaceAlt" />
            </div>
          ) : pagedProjects.length === 0 ? (
            <p className="rounded-xl bg-tint/60 p-8 text-center text-light dark:bg-surface dark:text-slate-400">
              No projects match this category yet.
            </p>
          ) : (
            pagedProjects.map((project, idx) => (
              <WorkCard key={project.id} project={project} index={idx} />
            ))
          )}
        </div>

        <PaginationBar
          pageCount={pageCount}
          currentPage={currentPage}
          onPageChange={handlePageChange}
          totalItems={filtered.length}
          itemsPerPage={itemsPerPage}
          itemLabel="projects"
        />
      </section>
    </PageTransition>
  );
}
