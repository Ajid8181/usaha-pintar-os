export default function AppLoading() {
  return (
    <div className="space-y-6 animate-pulse">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="space-y-2">
          <div className="h-7 w-48 rounded-lg bg-slate-200" />
          <div className="h-4 w-72 rounded-md bg-slate-200/80" />
        </div>
        <div className="flex gap-2">
          <div className="h-9 w-32 rounded-lg bg-slate-200" />
          <div className="h-9 w-24 rounded-lg bg-slate-200/80" />
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {[1, 2, 3, 4].map((i) => (
          <div
            key={i}
            className="h-28 rounded-xl border border-slate-200 bg-white p-5 space-y-3"
          >
            <div className="h-3.5 w-28 rounded bg-slate-200/80" />
            <div className="h-7 w-36 rounded bg-slate-200" />
            <div className="h-3 w-40 rounded bg-slate-200/70" />
          </div>
        ))}
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="h-72 rounded-xl border border-slate-200 bg-white p-5 lg:col-span-2" />
        <div className="h-72 rounded-xl border border-slate-200 bg-white p-5" />
      </div>

      <div className="h-64 rounded-xl border border-slate-200 bg-white p-5" />
    </div>
  );
}
