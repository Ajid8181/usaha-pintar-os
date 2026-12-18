import Link from "next/link";
import {
  ArrowRight,
  BarChart3,
  Building2,
  CheckCircle2,
  Package,
  ShieldCheck,
  ShoppingCart,
  Users,
  Wallet,
} from "lucide-react";

const FEATURES = [
  {
    icon: ShoppingCart,
    title: "Kasir POS & Transaksi Atomik",
    desc: "Catat penjualan cepat, potong stok otomatis dalam satu transaksi database aman tanpa race condition.",
  },
  {
    icon: Package,
    title: "Manajemen Produk & Stok",
    desc: "Pantau SKU, harga modal, harga jual, peringatan stok menipis, serta riwayat keluar-masuk barang.",
  },
  {
    icon: Wallet,
    title: "Pengeluaran & Arus Kas",
    desc: "Catat beban operasional harian seperti sewa, listrik, gaji, dan bahan baku secara terstruktur.",
  },
  {
    icon: BarChart3,
    title: "Laporan Keuangan & Analisis Laba",
    desc: "Hitung omzet, HPP, laba kotor, laba bersih, margin produk, dan performa harian secara real-time.",
  },
  {
    icon: Building2,
    title: "Multi-Bisnis & Multi-User",
    desc: "Kelola banyak cabang atau unit usaha dari satu akun dengan isolasi data ketat per bisnis.",
  },
  {
    icon: ShieldCheck,
    title: "RBAC & Row Level Security",
    desc: "Kontrol akses peran Owner, Admin, Manager, Cashier, dan Viewer yang ditegakkan hingga level PostgreSQL.",
  },
];

export default function LandingPage() {
  return (
    <div className="min-h-screen flex flex-col bg-slate-50 text-slate-900">
      {/* Header */}
      <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/90 backdrop-blur">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6">
          <Link href="/" className="flex items-center gap-2.5 font-bold text-slate-900">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-600 text-white shadow-sm">
              <Building2 className="h-5 w-5" />
            </span>
            <span className="text-lg tracking-tight">Usaha Pintar OS</span>
          </Link>

          <div className="flex items-center gap-3">
            <Link
              href="/login"
              className="rounded-lg px-3.5 py-2 text-sm font-medium text-slate-700 hover:bg-slate-100"
            >
              Masuk
            </Link>
            <Link
              href="/register"
              className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-4 py-2 text-sm font-medium text-white shadow-sm hover:bg-emerald-700"
            >
              Daftar Gratis
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </div>
      </header>

      {/* Hero */}
      <main className="flex-1">
        <section className="mx-auto max-w-6xl px-4 py-16 sm:px-6 sm:py-24">
          <div className="mx-auto max-w-3xl text-center">
            <span className="inline-flex items-center gap-2 rounded-full border border-emerald-200 bg-emerald-50 px-3.5 py-1 text-xs font-semibold text-emerald-700">
              <CheckCircle2 className="h-3.5 w-3.5" />
              Dirancang Khusus untuk UMKM Indonesia
            </span>
            <h1 className="mt-6 text-3xl font-extrabold tracking-tight text-slate-900 sm:text-5xl">
              Kelola Penjualan, Stok, dan Laba Bersih Bisnis Anda dalam Satu OS
            </h1>
            <p className="mt-5 text-base text-slate-600 sm:text-lg">
              Usaha Pintar OS membantu pemilik warung, toko retail, kedai kopi, hingga bisnis
              multi-cabang memantau omzet, HPP, pengeluaran, pelanggan, dan tim kasir secara
              real-time dan aman.
            </p>
            <div className="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row">
              <Link
                href="/register"
                className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-600 px-6 py-3.5 text-sm font-semibold text-white shadow-sm hover:bg-emerald-700 sm:w-auto"
              >
                Mulai Kelola Bisnis Sekarang
                <ArrowRight className="h-4 w-4" />
              </Link>
              <Link
                href="/login"
                className="inline-flex w-full items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-6 py-3.5 text-sm font-semibold text-slate-700 hover:bg-slate-100 sm:w-auto"
              >
                Sudah Punya Akun? Masuk
              </Link>
            </div>
          </div>

          {/* Feature Grid */}
          <div className="mt-16 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {FEATURES.map((feat) => {
              const Icon = feat.icon;
              return (
                <div
                  key={feat.title}
                  className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs transition hover:border-emerald-200 hover:shadow-sm"
                >
                  <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600">
                    <Icon className="h-5 w-5" />
                  </div>
                  <h2 className="mt-4 text-base font-semibold text-slate-900">{feat.title}</h2>
                  <p className="mt-2 text-sm leading-relaxed text-slate-600">{feat.desc}</p>
                </div>
              );
            })}
          </div>

          {/* Role Banner */}
          <div className="mt-16 rounded-2xl border border-slate-200 bg-white p-6 sm:p-8">
            <div className="flex flex-col gap-6 sm:flex-row sm:items-center sm:justify-between">
              <div className="max-w-xl">
                <div className="flex items-center gap-2 text-sm font-semibold text-emerald-700">
                  <Users className="h-4 w-4" />
                  Kolaborasi Tim Terstruktur
                </div>
                <h3 className="mt-2 text-xl font-bold text-slate-900">
                  5 Peran Akses: Owner, Admin, Manager, Cashier, & Viewer
                </h3>
                <p className="mt-2 text-sm text-slate-600">
                  Undang tim Anda ke masing-masing bisnis dengan hak akses yang sesuai. Data antar
                  bisnis terisolasi penuh menggunakan PostgreSQL Row Level Security.
                </p>
              </div>
              <Link
                href="/register"
                className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl bg-slate-900 px-5 py-3 text-sm font-semibold text-white hover:bg-slate-800"
              >
                Buat Akun Bisnis
                <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t border-slate-200 bg-white py-6 text-center text-xs text-slate-500">
        © {new Date().getFullYear()} Usaha Pintar OS. Sistem Manajemen Bisnis UMKM Indonesia.
      </footer>
    </div>
  );
}
