import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import { FaSearch, FaTimes } from 'react-icons/fa';
import { usePortfolio } from '../context/PortfolioContext.jsx';
import { useDebounce } from '../hooks/useDebounce.js';
import WorkCard from '../components/WorkCard.jsx';
import ProjectQuickViewModal from '../components/ProjectQuickViewModal.jsx';
import { WorkCardSkeleton } from '../components/SkeletonLoader.jsx';
import PaginationBar from '../components/PaginationBar.jsx';
import PageTransition from '../components/PageTransition.jsx';

export default function WorksPage() {
  const { projects, profile, loading } = usePortfolio();
  const [filter, setFilter] = useState('All');
  const [searchInput, setSearchInput] = useState('');
  const debouncedQuery = useDebounce(searchInput, 250);
  const [currentPage, setCurrentPage] = useState(0);
  const [quickViewProject, setQuickViewProject] = useState(null);
  const handleCloseQuickView = useCallback(() => setQuickViewProject(null), []);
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
  }, [filter, debouncedQuery, itemsPerPage]);

  const filtered = useMemo(() => {
    const q = debouncedQuery.trim().toLowerCase();
    return projects.filter((p) => {
      const catOk =
        filter === 'All' ||
        String(p.category || '')
          .toLowerCase()
          .includes(filter.toLowerCase());
      if (!catOk) return false;
      if (!q) return true;
      return (
        String(p.title || '').toLowerCase().includes(q) ||
        String(p.summary || '').toLowerCase().includes(q) ||
        String(p.techStack || '').toLowerCase().includes(q) ||
        String(p.category || '').toLowerCase().includes(q)
      );
    });
  }, [projects, filter, debouncedQuery]);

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
      <section ref={topRef} className="mx-auto max-w-[1152px] scroll-mt-20 px-4 py-16 sm:px-8 sm:py-20 lg:px-14">
        <div className="flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
          <div className="text-left">
            <span className="section-eyebrow">Work</span>
            <h1 className="mt-1.5 text-[32px] font-black tracking-tight text-dark dark:text-white sm:text-[42px]">
              Projects
            </h1>
          </div>

          <div className="flex w-full flex-col gap-3 sm:w-auto sm:flex-row sm:items-center">
            <div className="relative w-full sm:w-64">
              <FaSearch className="pointer-events-none absolute left-3.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
              <input
                type="search"
                enterKeyHint="search"
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
                placeholder="Search title or stack..."
                aria-label="Search projects"
                className="input-field rounded-full py-2 pl-9 pr-9 text-[13.5px]"
              />
              {searchInput && (
                <button
                  type="button"
                  onClick={() => setSearchInput('')}
                  aria-label="Clear search"
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-primary"
                >
                  <FaTimes className="h-3.5 w-3.5" />
                </button>
              )}
            </div>
          </div>
        </div>

        <div className="mt-6 flex flex-wrap gap-2" role="group" aria-label="Filter projects by category">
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

        <div className="mt-10 space-y-6">
          {loading && projects.length === 0 ? (
            <WorkCardSkeleton count={3} />
          ) : pagedProjects.length === 0 ? (
            <div className="rounded-2xl border border-divider/60 bg-tint/60 p-10 text-center dark:border-white/10 dark:bg-surface">
              <p className="text-[15px] font-semibold text-dark dark:text-white">
                No projects match your current filter.
              </p>
              <p className="mt-1 text-[13.5px] text-light dark:text-slate-400">
                Try clearing your search or choosing &quot;All&quot; categories.
              </p>
              {(filter !== 'All' || searchInput) && (
                <button
                  type="button"
                  onClick={() => {
                    setFilter('All');
                    setSearchInput('');
                  }}
                  className="btn-outline mt-4 rounded-full px-5 py-1.5 text-[13px]"
                >
                  Reset filters
                </button>
              )}
            </div>
          ) : (
            pagedProjects.map((project, idx) => (
              <WorkCard
                key={project.id}
                project={project}
                index={idx}
                onQuickView={setQuickViewProject}
              />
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

      <ProjectQuickViewModal
        project={quickViewProject}
        onClose={handleCloseQuickView}
      />
    </PageTransition>
  );
}
