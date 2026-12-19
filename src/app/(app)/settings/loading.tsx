import { PageHeaderSkeleton, Skeleton } from "@/components/ui/skeleton";

export default function SettingsLoading() {
  return (
    <div className="space-y-6 animate-page-in">
      <PageHeaderSkeleton actionCount={0} />

      {[1, 2].map((section) => (
        <div
          key={section}
          className="rounded-xl border border-slate-200 bg-white p-6 space-y-5"
        >
          <div className="space-y-1.5">
            <Skeleton className="h-5 w-40" />
            <Skeleton className="h-3.5 w-64 max-w-full" />
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            {[1, 2, 3, 4].map((field) => (
              <div key={field} className="space-y-2">
                <Skeleton className="h-3.5 w-24" />
                <Skeleton className="h-9 w-full" />
              </div>
            ))}
          </div>
          <Skeleton className="h-9 w-36" />
        </div>
      ))}

      <div className="rounded-xl border border-slate-200 bg-white p-6 space-y-4">
        <div className="space-y-1.5">
          <Skeleton className="h-5 w-36" />
          <Skeleton className="h-3.5 w-60 max-w-full" />
        </div>
        <div className="space-y-2.5">
          {[1, 2, 3].map((m) => (
            <div
              key={m}
              className="flex items-center justify-between rounded-lg border border-slate-100 p-3"
            >
              <div className="space-y-1.5">
                <Skeleton className="h-4 w-36" />
                <Skeleton className="h-3 w-48" />
              </div>
              <Skeleton className="h-7 w-24 rounded-full" />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
