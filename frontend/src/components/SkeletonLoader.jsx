export function HomeHeroSkeleton() {
  return (
    <div className="mx-auto max-w-[1152px] px-4 py-14 sm:px-8 lg:px-14" aria-busy="true" aria-label="Loading portfolio">
      <div className="flex flex-col-reverse items-center gap-10 lg:flex-row lg:justify-between">
        <div className="w-full max-w-[560px] animate-pulse space-y-5">
          <div className="mx-auto h-7 w-48 rounded-full bg-tint dark:bg-surfaceAlt lg:mx-0" />
          <div className="h-12 w-5/6 rounded-xl bg-tint dark:bg-surfaceAlt" />
          <div className="h-9 w-2/3 rounded-xl bg-tint dark:bg-surfaceAlt" />
          <div className="space-y-2.5 pt-2">
            <div className="h-4 w-full rounded bg-tint/90 dark:bg-surfaceAlt" />
            <div className="h-4 w-11/12 rounded bg-tint/90 dark:bg-surfaceAlt" />
            <div className="h-4 w-3/4 rounded bg-tint/90 dark:bg-surfaceAlt" />
          </div>
          <div className="flex flex-wrap justify-center gap-3 pt-2 lg:justify-start">
            <div className="h-12 w-44 rounded-lg bg-primary/25" />
            <div className="h-12 w-44 rounded-lg bg-tint dark:bg-surfaceAlt" />
          </div>
        </div>
        <div className="h-[244px] w-[244px] shrink-0 animate-pulse rounded-full bg-tint dark:bg-surfaceAlt sm:h-[320px] sm:w-[320px]" />
      </div>
    </div>
  );
}

export function WorkCardSkeleton({ count = 3 }) {
  return (
    <div className="space-y-6" aria-busy="true" aria-label="Loading projects">
      {Array.from({ length: count }).map((_, idx) => (
        <div
          key={idx}
          className="animate-pulse rounded-2xl border border-divider/70 bg-white p-4 dark:border-white/10 dark:bg-surface sm:p-5"
        >
          <div className="flex flex-col gap-5 sm:flex-row sm:gap-6">
            <div className="aspect-[260/185] w-full shrink-0 rounded-xl bg-tint dark:bg-surfaceAlt sm:h-[185px] sm:w-[260px]" />
            <div className="flex flex-1 flex-col justify-between gap-4">
              <div className="space-y-3">
                <div className="h-7 w-2/3 rounded-lg bg-tint dark:bg-surfaceAlt" />
                <div className="flex gap-2.5">
                  <div className="h-6 w-14 rounded-full bg-tint dark:bg-surfaceAlt" />
                  <div className="h-6 w-28 rounded-full bg-tint/80 dark:bg-surfaceAlt" />
                </div>
                <div className="space-y-2 pt-1">
                  <div className="h-4 w-full rounded bg-tint/80 dark:bg-surfaceAlt" />
                  <div className="h-4 w-5/6 rounded bg-tint/80 dark:bg-surfaceAlt" />
                </div>
              </div>
              <div className="flex flex-wrap justify-between gap-2 border-t border-divider/40 pt-3 dark:border-white/10">
                <div className="flex gap-2">
                  <div className="h-6 w-16 rounded-full bg-tint dark:bg-surfaceAlt" />
                  <div className="h-6 w-20 rounded-full bg-tint dark:bg-surfaceAlt" />
                </div>
                <div className="flex gap-2">
                  <div className="h-8 w-24 rounded-lg bg-tint dark:bg-surfaceAlt" />
                  <div className="h-8 w-16 rounded-lg bg-tint dark:bg-surfaceAlt" />
                </div>
              </div>
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}

export function WorkDetailSkeleton() {
  return (
    <div className="mx-auto max-w-[880px] animate-pulse space-y-6 px-4 py-12 sm:px-8" aria-busy="true" aria-label="Loading project details">
      <div className="h-4 w-24 rounded bg-tint dark:bg-surfaceAlt" />
      <div className="h-10 w-3/4 rounded-xl bg-tint dark:bg-surfaceAlt" />
      <div className="flex flex-wrap gap-2">
        <div className="h-7 w-16 rounded-full bg-primary/25" />
        <div className="h-7 w-24 rounded-full bg-tint dark:bg-surfaceAlt" />
        <div className="h-7 w-20 rounded-full bg-tint dark:bg-surfaceAlt" />
      </div>
      <div className="space-y-2">
        <div className="h-4 w-full rounded bg-tint dark:bg-surfaceAlt" />
        <div className="h-4 w-4/5 rounded bg-tint dark:bg-surfaceAlt" />
      </div>
      <div className="aspect-[16/9] w-full rounded-2xl bg-tint dark:bg-surfaceAlt" />
    </div>
  );
}
