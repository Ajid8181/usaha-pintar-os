import { PageHeaderSkeleton, Skeleton } from "@/components/ui/skeleton";

export default function PosLoading() {
  return (
    <div className="space-y-6 animate-page-in">
      <PageHeaderSkeleton actionCount={0} />

      <div className="grid gap-6 lg:grid-cols-3">
        {/* Product Catalog */}
        <div className="space-y-4 lg:col-span-2">
          <Skeleton className="h-10 w-full rounded-xl" />

          <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
            {[1, 2, 3, 4, 5, 6].map((i) => (
              <div
                key={i}
                className="rounded-xl border border-slate-200 bg-white p-4 space-y-3"
              >
                <div className="flex items-start justify-between gap-2">
                  <Skeleton className="h-4 w-2/3" />
                  <Skeleton className="h-5 w-14 rounded-full" />
                </div>
                <Skeleton className="h-3 w-1/3" />
                <div className="flex items-center justify-between pt-2">
                  <Skeleton className="h-5 w-24" />
                  <Skeleton className="h-8 w-8 rounded-lg" />
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Cart Summary */}
        <div className="rounded-xl border border-slate-200 bg-white p-5 space-y-4 h-fit">
          <div className="flex items-center justify-between">
            <Skeleton className="h-5 w-32" />
            <Skeleton className="h-5 w-16 rounded-full" />
          </div>
          <div className="space-y-3 py-4 border-y border-slate-100">
            {[1, 2].map((i) => (
              <div key={i} className="flex items-center justify-between gap-3">
                <div className="space-y-1.5 flex-1">
                  <Skeleton className="h-4 w-3/4" />
                  <Skeleton className="h-3 w-1/3" />
                </div>
                <Skeleton className="h-8 w-20 rounded-lg" />
              </div>
            ))}
          </div>
          <div className="space-y-3">
            <Skeleton className="h-9 w-full" />
            <Skeleton className="h-9 w-full" />
            <div className="flex justify-between pt-2">
              <Skeleton className="h-5 w-16" />
              <Skeleton className="h-6 w-28" />
            </div>
            <Skeleton className="h-11 w-full rounded-xl" />
          </div>
        </div>
      </div>
    </div>
  );
}
