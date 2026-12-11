export function MenuGridSkeleton({ count = 6 }: { count?: number }) {
  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
      {Array.from({ length: count }).map((_, i) => (
        <div
          key={i}
          className="rounded-3xl bg-white/70 dark:bg-coffee-900/60 border border-coffee-200/40 dark:border-coffee-700/40 overflow-hidden shadow-card"
        >
          <div className="h-52 w-full shimmer-bg" />
          <div className="p-5 space-y-3">
            <div className="h-5 w-2/3 rounded-lg shimmer-bg" />
            <div className="h-4 w-full rounded-lg shimmer-bg" />
            <div className="h-4 w-4/5 rounded-lg shimmer-bg" />
            <div className="pt-2 flex items-center justify-between">
              <div className="h-6 w-20 rounded-lg shimmer-bg" />
              <div className="h-10 w-28 rounded-xl shimmer-bg" />
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}

export function DashboardSkeleton() {
  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {Array.from({ length: 4 }).map((_, i) => (
          <div key={i} className="h-28 rounded-2xl shimmer-bg" />
        ))}
      </div>
      <div className="h-80 rounded-3xl shimmer-bg" />
    </div>
  );
}
