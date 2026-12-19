import Image from "next/image";

export default function RootLoading() {
  return (
    <div className="min-h-screen flex flex-col items-center justify-center bg-slate-50 px-4">
      <div className="flex flex-col items-center gap-5">
        <div className="relative">
          <Image
            src="/logo-icon.png"
            alt="Usaha Pintar OS"
            width={512}
            height={512}
            className="h-14 w-14 rounded-2xl shadow-sm"
            priority
          />
        </div>
        <div className="w-44 h-1.5 overflow-hidden rounded-full bg-slate-200">
          <div className="h-full w-1/2 rounded-full bg-emerald-500 animate-indeterminate-bar" />
        </div>
        <p className="text-xs font-medium text-slate-400">
          Memuat Usaha Pintar OS...
        </p>
      </div>
    </div>
  );
}
