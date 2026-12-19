import Link from "next/link";

export default function NotFound() {
  return (
    <div className="min-h-screen flex items-center justify-center bg-slate-50 px-4">
      <div className="max-w-md w-full rounded-2xl border border-slate-200 bg-white p-8 text-center shadow-xs space-y-4">
        <p className="text-4xl font-extrabold text-emerald-600">404</p>
        <h1 className="text-xl font-bold text-slate-900">Halaman Tidak Ditemukan</h1>
        <p className="text-sm text-slate-600">
          Alamat yang Anda buka mungkin sudah dipindahkan atau salah ketik.
        </p>
        <div className="flex justify-center gap-2 pt-2">
          <Link
            href="/"
            className="inline-flex h-10 items-center justify-center rounded-lg bg-emerald-600 px-5 text-sm font-medium text-white hover:bg-emerald-700"
          >
            Ke Beranda
          </Link>
          <Link
            href="/dashboard"
            className="inline-flex h-10 items-center justify-center rounded-lg border border-slate-200 bg-white px-5 text-sm font-medium text-slate-700 hover:bg-slate-50"
          >
            Ke Dashboard
          </Link>
        </div>
      </div>
    </div>
  );
}
