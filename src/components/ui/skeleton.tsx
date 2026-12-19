import { cn } from "@/lib/utils";

export function Skeleton({ className }: { className?: string }) {
  return (
    <div
      aria-hidden="true"
      className={cn("skeleton rounded-lg", className)}
    />
  );
}

export function PageHeaderSkeleton({
  actionCount = 1,
}: {
  actionCount?: number;
}) {
  return (
    <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
      <div className="space-y-2">
        <Skeleton className="h-7 w-48" />
        <Skeleton className="h-4 w-72 max-w-full" />
      </div>
      {actionCount > 0 && (
        <div className="flex flex-wrap gap-2">
          {Array.from({ length: actionCount }).map((_, i) => (
            <Skeleton
              key={i}
              className={i === 0 ? "h-9 w-36" : "h-9 w-24"}
            />
          ))}
        </div>
      )}
    </div>
  );
}

export function TablePageSkeleton({
  rows = 6,
  cols = 5,
  hasSearch = true,
  hasSummaryCards = 0,
  actionCount = 1,
}: {
  rows?: number;
  cols?: number;
  hasSearch?: boolean;
  hasSummaryCards?: number;
  actionCount?: number;
}) {
  return (
    <div className="space-y-6 animate-page-in">
      <PageHeaderSkeleton actionCount={actionCount} />

      {hasSummaryCards > 0 && (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: hasSummaryCards }).map((_, i) => (
            <div
              key={i}
              className="rounded-xl border border-slate-200 bg-white p-5 space-y-3"
            >
              <Skeleton className="h-3.5 w-28" />
              <Skeleton className="h-7 w-36" />
              <Skeleton className="h-3 w-44 max-w-full" />
            </div>
          ))}
        </div>
      )}

      <div className="rounded-xl border border-slate-200 bg-white">
        {hasSearch && (
          <div className="flex flex-col gap-3 border-b border-slate-100 p-4 sm:flex-row sm:items-center sm:justify-between">
            <Skeleton className="h-9 w-full sm:w-72" />
            <Skeleton className="h-5 w-24" />
          </div>
        )}

        <div className="divide-y divide-slate-100 p-4">
          <div
            className="grid gap-4 pb-3"
            style={{ gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))` }}
          >
            {Array.from({ length: cols }).map((_, i) => (
              <Skeleton key={i} className="h-3.5 w-20" />
            ))}
          </div>

          {Array.from({ length: rows }).map((_, r) => (
            <div
              key={r}
              className="grid items-center gap-4 py-3.5"
              style={{ gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))` }}
            >
              {Array.from({ length: cols }).map((_, c) => (
                <Skeleton
                  key={c}
                  className={cn(
                    "h-4",
                    c === 0 ? "w-4/5" : c === cols - 1 ? "w-16 ml-auto" : "w-3/5"
                  )}
                />
              ))}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
