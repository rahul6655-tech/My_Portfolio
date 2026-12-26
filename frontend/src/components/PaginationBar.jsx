import ReactPaginate from 'react-paginate';
import { FaChevronLeft, FaChevronRight } from 'react-icons/fa';

export default function PaginationBar({
  pageCount,
  currentPage,
  onPageChange,
  totalItems = 0,
  itemsPerPage = 3,
  itemLabel = 'projects',
}) {
  if (pageCount <= 1) return null;

  const start = currentPage * itemsPerPage + 1;
  const end = Math.min(totalItems, (currentPage + 1) * itemsPerPage);

  return (
    <div className="mt-8 flex flex-col items-center justify-between gap-4 border-t border-divider/60 pt-6 dark:border-white/10 sm:flex-row">
      {totalItems > 0 && (
        <p className="text-[13px] font-medium text-light dark:text-slate-400">
          Showing <span className="font-bold text-dark dark:text-white">{start}&ndash;{end}</span> of{' '}
          <span className="font-bold text-dark dark:text-white">{totalItems}</span> {itemLabel}
        </p>
      )}

      <ReactPaginate
        breakLabel="..."
        previousLabel={
          <span className="inline-flex items-center gap-1.5">
            <FaChevronLeft className="h-3 w-3" />
            <span className="hidden min-[400px]:inline">Prev</span>
          </span>
        }
        nextLabel={
          <span className="inline-flex items-center gap-1.5">
            <span className="hidden min-[400px]:inline">Next</span>
            <FaChevronRight className="h-3 w-3" />
          </span>
        }
        onPageChange={({ selected }) => onPageChange(selected)}
        pageRangeDisplayed={2}
        marginPagesDisplayed={1}
        pageCount={pageCount}
        forcePage={currentPage}
        renderOnZeroPageCount={null}
        containerClassName="flex flex-wrap items-center justify-center gap-1.5 select-none"
        pageLinkClassName="flex h-9 min-w-[36px] items-center justify-center rounded-lg border border-divider/80 bg-white px-3 text-[13.5px] font-semibold text-dark transition hover:border-secondary hover:text-secondary dark:border-white/15 dark:bg-surface dark:text-slate-200 dark:hover:border-secondary"
        activeLinkClassName="!border-primary !bg-primary !text-white shadow-glow hover:!text-white"
        previousLinkClassName="flex h-9 items-center justify-center rounded-lg border border-divider/80 bg-white px-3 text-[13px] font-semibold text-dark transition hover:border-secondary hover:text-secondary dark:border-white/15 dark:bg-surface dark:text-slate-200 dark:hover:border-secondary"
        nextLinkClassName="flex h-9 items-center justify-center rounded-lg border border-divider/80 bg-white px-3 text-[13px] font-semibold text-dark transition hover:border-secondary hover:text-secondary dark:border-white/15 dark:bg-surface dark:text-slate-200 dark:hover:border-secondary"
        breakLinkClassName="flex h-9 w-8 items-center justify-center text-light dark:text-slate-400"
        disabledLinkClassName="opacity-40 pointer-events-none"
      />
    </div>
  );
}
