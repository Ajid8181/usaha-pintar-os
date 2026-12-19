import Link from "next/link";
import Image from "next/image";
import {
  ArrowRight,
  BarChart3,
  CheckCircle2,
  MessageCircle,
  Package,
  ShieldCheck,
  ShoppingCart,
  Store,
  Users,
  Wallet,
} from "lucide-react";

const FEATURES = [
  {
    icon: ShoppingCart,
    title: "Kasir Cepat dari HP",
    desc: "Pilih barang, terima Tunai, QRIS, atau Transfer, lalu stok langsung berkurang otomatis tanpa takut selisih dobel.",
  },
  {
    icon: Package,
    title: "Pantau Stok & Pengingat Habis",
    desc: "Tahu barang mana yang hampir habis sebelum pembeli kecewa. Semua barang masuk dan keluar tercatat rapi.",
  },
  {
    icon: Wallet,
    title: "Catat Belanja & Biaya Harian",
    desc: "Listrik, sewa tempat, bahan baku, hingga gaji staf masuk satu catatan supaya uang usaha tidak tercampur uang pribadi.",
  },
  {
    icon: BarChart3,
    title: "Tahu Untung Bersih Tiap Hari",
    desc: "Lihat uang masuk, modal barang, biaya operasional, dan untung bersih dalam angka sederhana yang bisa diunduh ke CSV atau PDF.",
  },
  {
    icon: Store,
    title: "Kelola Banyak Cabang",
    desc: "Punya dua toko atau lebih? Pindah laporan antar cabang dalam satu klik dari satu akun yang sama.",
  },
  {
    icon: ShieldCheck,
    title: "Atur Hak Akses Tim",
    desc: "Beri akses kasir hanya untuk jualan, manajer untuk stok & biaya, dan pemilik untuk semua laporan. Data tiap toko tetap terpisah aman.",
  },
];

const STEPS = [
  {
    step: "1",
    title: "Buat Akun & Nama Usaha",
    desc: "Daftar dengan email Anda, isi nama toko atau warung, selesai kurang dari 1 menit.",
  },
  {
    step: "2",
    title: "Masukkan Produk Pertama",
    desc: "Tambahkan barang jualan satu per satu, unggah lewat CSV, atau coba dulu dengan data contoh.",
  },
  {
    step: "3",
    title: "Catat Penjualan & Lihat Untung",
    desc: "Mulai transaksi di kasir, kirim struk lewat WhatsApp atau cetak, dan pantau untung bersih langsung.",
  },
];

const DUMMY_TESTIMONIALS = [
  {
    quote:
      "Sekarang sebelum tutup warung saya tinggal buka HP, langsung kelihatan laku berapa dan untung bersihnya berapa.",
    author: "Bu Sari (DUMMY)",
    role: "Contoh — Warung Sembako, Bekasi",
  },
  {
    quote:
      "Kasir cukup pegang layar jualan saja, data harga modal dan laporan tetap aman di akun saya.",
    author: "Raka (DUMMY)",
    role: "Contoh — Kedai Kopi, Bandung",
  },
  {
    quote:
      "Enak sekali karena ada pengingat stok menipis, jadi tidak pernah kehabisan barang laris di akhir pekan.",
    author: "Mbak Dewi (DUMMY)",
    role: "Contoh — Toko Baju, Surabaya",
  },
];

const PLANS = [
  {
    name: "Mulai Gratis",
    price: "Rp0",
    period: "selamanya",
    desc: "Cocok untuk warung dan usaha rumahan yang baru mulai rapi.",
    features: [
      "Kasir HP & struk WhatsApp / cetak",
      "Produk, stok, dan pengingat menipis",
      "Catatan pengeluaran & untung bersih",
      "Ekspor laporan CSV & PDF",
    ],
    cta: "Mulai Gratis",
    highlighted: false,
  },
  {
    name: "Berkembang (DUMMY)",
    price: "Rp99.000",
    period: "per bulan",
    desc: "Rencana paket untuk toko ramai dan usaha banyak cabang. Harga indikatif.",
    features: [
      "Semua fitur paket Gratis",
      "Multi-cabang & banyak staf",
      "Pengaturan peran Owner, Admin, Manajer, Kasir, Pengamat",
      "Dukungan prioritas via WhatsApp",
    ],
    cta: "Coba Dulu Gratis",
    highlighted: true,
  },
];

const FAQS = [
  {
    q: "Apakah bisa dipakai dari HP Android biasa?",
    a: "Bisa. Usaha Pintar OS dirancang ringan dan nyaman di layar HP Android menengah ke bawah. Anda juga bisa menambahkannya ke layar utama seperti aplikasi.",
  },
  {
    q: "Apakah ada biaya tersembunyi untuk mulai mencoba?",
    a: "Tidak. Anda bisa langsung mendaftar dan mencatat penjualan pertama tanpa kartu kredit.",
  },
  {
    q: "Bagaimana jika kasir mengetuk tombol Bayar dua kali saat sinyal lemah?",
    a: "Sistem kami menggunakan pengaman transaksi ganda agar satu checkout tidak memotong stok dua kali.",
  },
  {
    q: "Apakah data toko saya bisa dilihat pemilik toko lain?",
    a: "Tidak. Setiap usaha dipisahkan secara ketat di level basis data dan server sehingga hanya anggota yang Anda undang yang bisa melihatnya.",
  },
];

const SITE_URL =
  process.env.NEXT_PUBLIC_APP_URL || "https://usaha-pintar-os.vercel.app";

const jsonLd = [
  {
    "@context": "https://schema.org",
    "@type": "SoftwareApplication",
    name: "Usaha Pintar OS",
    applicationCategory: "BusinessApplication",
    operatingSystem: "Web, Android, iOS",
    description:
      "Aplikasi kasir, stok barang, pengeluaran, dan laporan untung bersih untuk UMKM Indonesia.",
    url: SITE_URL,
    offers: {
      "@type": "Offer",
      price: "0",
      priceCurrency: "IDR",
    },
  },
  {
    "@context": "https://schema.org",
    "@type": "Organization",
    name: "Usaha Pintar OS",
    url: SITE_URL,
    logo: `${SITE_URL}/logo.png`,
  },
];

export default function LandingPage() {
  return (
    <div className="min-h-screen flex flex-col bg-slate-50 text-slate-900">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />

      {/* Header */}
      <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/95 backdrop-blur">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6">
          <Link href="/" className="flex items-center">
            <Image
              src="/logo.png"
              alt="Usaha Pintar OS"
              width={640}
              height={146}
              sizes="(max-width: 640px) 130px, 160px"
              className="h-8 w-auto object-contain"
              priority
            />
          </Link>

          <nav aria-label="Navigasi utama" className="hidden items-center gap-6 text-sm font-medium text-slate-600 md:flex">
            <a href="#fitur" className="hover:text-emerald-700">Fitur</a>
            <a href="#cara-kerja" className="hover:text-emerald-700">Cara Kerja</a>
            <a href="#harga" className="hover:text-emerald-700">Paket</a>
            <a href="#faq" className="hover:text-emerald-700">FAQ</a>
          </nav>

          <div className="flex items-center gap-2 sm:gap-3">
            <Link
              href="/login"
              className="inline-flex h-10 items-center rounded-lg px-3.5 text-sm font-medium text-slate-700 hover:bg-slate-100"
            >
              Masuk
            </Link>
            <Link
              href="/register"
              className="inline-flex h-10 items-center gap-1.5 rounded-lg bg-emerald-600 px-4 text-sm font-medium text-white shadow-sm hover:bg-emerald-700"
            >
              Daftar Gratis
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </div>
        </div>
      </header>

      <main className="flex-1">
        {/* Hero */}
        <section className="mx-auto max-w-6xl px-4 py-14 sm:px-6 sm:py-20">
          <div className="mx-auto max-w-3xl text-center">
            <span className="inline-flex items-center gap-2 rounded-full border border-emerald-200 bg-emerald-50 px-3.5 py-1 text-xs font-semibold text-emerald-800">
              <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
              Untuk Warung, Toko Retail, & Kedai Kopi Indonesia
            </span>
            <h1 className="mt-6 text-3xl font-extrabold tracking-tight text-slate-900 sm:text-5xl">
              Tahu Untung Bersih Usahamu Tiap Hari Tanpa Buku Catatan
            </h1>
            <p className="mt-5 text-base leading-relaxed text-slate-600 sm:text-lg">
              Catat penjualan dari HP, pantau stok sebelum habis, dan pisahkan uang belanja toko
              dari uang pribadi — semua rapi dalam satu layar yang mudah dipahami siapa saja.
            </p>
            <div className="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row">
              <Link
                href="/register"
                className="inline-flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-emerald-600 px-6 text-sm font-semibold text-white shadow-sm hover:bg-emerald-700 sm:w-auto"
              >
                Coba Gratis Sekarang
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
              <Link
                href="/login"
                className="inline-flex h-12 w-full items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-6 text-sm font-semibold text-slate-700 hover:bg-slate-100 sm:w-auto"
              >
                Sudah Punya Akun? Masuk
              </Link>
            </div>
            <p className="mt-3 text-xs text-slate-600">
              Siap dipakai dalam kurang dari 5 menit. Tanpa kartu kredit.
            </p>
          </div>

          {/* Product Preview Mock (Illustrative Sample Data) */}
          <div className="mx-auto mt-12 max-w-4xl rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-6">
            <div className="mb-4 flex items-center justify-between border-b border-slate-100 pb-3">
              <div>
                <p className="text-xs font-medium text-slate-500">Contoh Tampilan Ringkasan (DATA ILUSTRASI)</p>
                <p className="text-base font-bold text-slate-900">Kopi & Warung Nusantara</p>
              </div>
              <span className="rounded-full bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-700">
                30 Hari Terakhir
              </span>
            </div>
            <div className="grid gap-3 sm:grid-cols-3">
              <div className="rounded-xl border border-slate-100 bg-slate-50 p-4">
                <p className="text-xs text-slate-600">Uang Masuk Bersih</p>
                <p className="mt-1 text-xl font-bold text-slate-900">Rp12.450.000</p>
                <p className="mt-1 text-xs text-slate-500">318 transaksi selesai</p>
              </div>
              <div className="rounded-xl border border-emerald-100 bg-emerald-50/70 p-4">
                <p className="text-xs text-emerald-800">Untung Bersih</p>
                <p className="mt-1 text-xl font-bold text-emerald-800">Rp3.820.000</p>
                <p className="mt-1 text-xs text-emerald-700">Sudah dikurangi modal & biaya</p>
              </div>
              <div className="rounded-xl border border-amber-100 bg-amber-50/70 p-4">
                <p className="text-xs text-amber-800">Pengingat Stok</p>
                <p className="mt-1 text-xl font-bold text-amber-800">3 barang</p>
                <p className="mt-1 text-xs text-amber-700">Hampir habis, perlu belanja ulang</p>
              </div>
            </div>
          </div>
        </section>

        {/* Features */}
        <section id="fitur" className="mx-auto max-w-6xl px-4 py-12 sm:px-6">
          <div className="mx-auto max-w-2xl text-center">
            <h2 className="text-2xl font-bold text-slate-900 sm:text-3xl">
              Semua Kebutuhan Usaha Kecil dalam Satu Aplikasi
            </h2>
            <p className="mt-2 text-sm text-slate-600 sm:text-base">
              Tidak perlu lagi menumpuk nota kertas atau hitung manual setiap malam.
            </p>
          </div>
          <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {FEATURES.map((feat) => {
              const Icon = feat.icon;
              return (
                <div
                  key={feat.title}
                  className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs transition hover:border-emerald-200 hover:shadow-sm"
                >
                  <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700">
                    <Icon className="h-5 w-5" aria-hidden="true" />
                  </div>
                  <h3 className="mt-4 text-base font-semibold text-slate-900">{feat.title}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-slate-600">{feat.desc}</p>
                </div>
              );
            })}
          </div>
        </section>

        {/* How it works */}
        <section id="cara-kerja" className="mx-auto max-w-6xl px-4 py-12 sm:px-6">
          <div className="rounded-2xl border border-slate-200 bg-white p-6 sm:p-10">
            <div className="mx-auto max-w-2xl text-center">
              <h2 className="text-2xl font-bold text-slate-900 sm:text-3xl">
                Cara Mulai dalam 3 Langkah Mudah
              </h2>
            </div>
            <div className="mt-8 grid gap-6 md:grid-cols-3">
              {STEPS.map((s) => (
                <div key={s.step} className="space-y-2">
                  <span className="inline-flex h-9 w-9 items-center justify-center rounded-full bg-emerald-600 text-sm font-bold text-white">
                    {s.step}
                  </span>
                  <h3 className="text-base font-semibold text-slate-900">{s.title}</h3>
                  <p className="text-sm leading-relaxed text-slate-600">{s.desc}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Testimonials (Explicitly marked DUMMY) */}
        <section className="mx-auto max-w-6xl px-4 py-12 sm:px-6">
          <div className="mx-auto max-w-2xl text-center">
            <span className="rounded-full border border-amber-200 bg-amber-50 px-3 py-1 text-xs font-medium text-amber-800">
              Contoh Tampilan Testimoni (DUMMY)
            </span>
            <h2 className="mt-3 text-2xl font-bold text-slate-900 sm:text-3xl">
              Cerita Pemilik Usaha
            </h2>
          </div>
          <div className="mt-8 grid gap-5 md:grid-cols-3">
            {DUMMY_TESTIMONIALS.map((item) => (
              <figure
                key={item.author}
                className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs"
              >
                <blockquote className="text-sm leading-relaxed text-slate-700">
                  &ldquo;{item.quote}&rdquo;
                </blockquote>
                <figcaption className="mt-4 border-t border-slate-100 pt-3">
                  <p className="text-sm font-semibold text-slate-900">{item.author}</p>
                  <p className="text-xs text-slate-500">{item.role}</p>
                </figcaption>
              </figure>
            ))}
          </div>
        </section>

        {/* Pricing */}
        <section id="harga" className="mx-auto max-w-6xl px-4 py-12 sm:px-6">
          <div className="mx-auto max-w-2xl text-center">
            <h2 className="text-2xl font-bold text-slate-900 sm:text-3xl">
              Paket Jelas & Ramah UMKM
            </h2>
            <p className="mt-2 text-sm text-slate-600">
              Mulai gratis tanpa risiko. Harga paket berbayar masih bersifat indikatif (DUMMY).
            </p>
          </div>
          <div className="mx-auto mt-8 grid max-w-4xl gap-5 md:grid-cols-2">
            {PLANS.map((plan) => (
              <div
                key={plan.name}
                className={`flex flex-col justify-between rounded-2xl border p-6 ${
                  plan.highlighted
                    ? "border-emerald-300 bg-white shadow-sm ring-1 ring-emerald-200"
                    : "border-slate-200 bg-white"
                }`}
              >
                <div>
                  <h3 className="text-lg font-bold text-slate-900">{plan.name}</h3>
                  <p className="mt-1 text-sm text-slate-600">{plan.desc}</p>
                  <p className="mt-5 flex items-baseline gap-1.5">
                    <span className="text-3xl font-extrabold text-slate-900">{plan.price}</span>
                    <span className="text-sm text-slate-500">/ {plan.period}</span>
                  </p>
                  <ul className="mt-5 space-y-2.5 text-sm text-slate-700">
                    {plan.features.map((f) => (
                      <li key={f} className="flex items-start gap-2">
                        <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" aria-hidden="true" />
                        <span>{f}</span>
                      </li>
                    ))}
                  </ul>
                </div>
                <Link
                  href="/register"
                  className={`mt-6 inline-flex h-11 items-center justify-center gap-2 rounded-xl px-5 text-sm font-semibold ${
                    plan.highlighted
                      ? "bg-emerald-600 text-white hover:bg-emerald-700"
                      : "bg-slate-900 text-white hover:bg-slate-800"
                  }`}
                >
                  {plan.cta}
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Link>
              </div>
            ))}
          </div>
        </section>

        {/* Role Banner */}
        <section className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
          <div className="rounded-2xl border border-slate-200 bg-white p-6 sm:p-8">
            <div className="flex flex-col gap-6 sm:flex-row sm:items-center sm:justify-between">
              <div className="max-w-xl">
                <div className="flex items-center gap-2 text-sm font-semibold text-emerald-700">
                  <Users className="h-4 w-4" aria-hidden="true" />
                  Bekerja Bersama Tim dengan Aman
                </div>
                <h2 className="mt-2 text-xl font-bold text-slate-900">
                  5 Peran Akses: Pemilik, Admin, Manajer, Kasir, & Pengamat
                </h2>
                <p className="mt-2 text-sm text-slate-600">
                  Undang staf sesuai tugasnya. Setiap usaha terpisah rapat sehingga laporan keuangan
                  Anda tetap pribadi dan terkendali.
                </p>
              </div>
              <Link
                href="/register"
                className="inline-flex h-11 shrink-0 items-center justify-center gap-2 rounded-xl bg-slate-900 px-5 text-sm font-semibold text-white hover:bg-slate-800"
              >
                Buat Akun Usaha
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
            </div>
          </div>
        </section>

        {/* FAQ */}
        <section id="faq" className="mx-auto max-w-4xl px-4 py-12 sm:px-6">
          <h2 className="text-center text-2xl font-bold text-slate-900 sm:text-3xl">
            Pertanyaan yang Sering Ditanyakan
          </h2>
          <div className="mt-8 space-y-3">
            {FAQS.map((item) => (
              <details
                key={item.q}
                className="group rounded-xl border border-slate-200 bg-white p-5 open:border-emerald-200"
              >
                <summary className="cursor-pointer list-none font-semibold text-slate-900 flex items-center justify-between gap-4">
                  <span>{item.q}</span>
                  <span className="text-emerald-600 text-lg group-open:rotate-45 transition-transform">+</span>
                </summary>
                <p className="mt-3 text-sm leading-relaxed text-slate-600">{item.a}</p>
              </details>
            ))}
          </div>

          <div className="mt-10 rounded-2xl border border-emerald-200 bg-emerald-50 p-6 text-center">
            <p className="text-sm font-semibold text-emerald-900">
              Butuh bantuan menyiapkan toko pertama Anda?
            </p>
            <p className="mt-1 text-sm text-emerald-800">
              Tim kami siap membantu lewat WhatsApp. (Nomor placeholder — ganti sebelum rilis komersial)
            </p>
            <a
              href="https://wa.me/6281200000000?text=Halo%20Usaha%20Pintar%20OS%2C%20saya%20mau%20tanya%20tentang%20aplikasi."
              target="_blank"
              rel="noopener noreferrer"
              className="mt-4 inline-flex h-11 items-center gap-2 rounded-xl bg-emerald-600 px-5 text-sm font-semibold text-white hover:bg-emerald-700"
            >
              <MessageCircle className="h-4 w-4" aria-hidden="true" />
              Chat WhatsApp Support (DUMMY)
            </a>
          </div>
        </section>
      </main>

      <footer className="border-t border-slate-200 bg-white">
        <div className="mx-auto flex max-w-6xl flex-col gap-6 px-4 py-8 sm:flex-row sm:items-center sm:justify-between sm:px-6">
          <div className="space-y-1">
            <Image
              src="/logo.png"
              alt="Usaha Pintar OS"
              width={640}
              height={146}
              sizes="140px"
              className="h-7 w-auto object-contain"
            />
            <p className="text-xs text-slate-600">
              © {new Date().getFullYear()} Usaha Pintar OS. Aplikasi kasir & keuangan UMKM Indonesia.
            </p>
          </div>
          <nav aria-label="Tautan footer" className="flex flex-wrap gap-x-5 gap-y-2 text-xs font-medium text-slate-600">
            <Link href="/about" className="hover:text-emerald-700">Tentang Kami</Link>
            <Link href="/privacy" className="hover:text-emerald-700">Kebijakan Privasi</Link>
            <Link href="/terms" className="hover:text-emerald-700">Syarat & Ketentuan</Link>
            <Link href="/login" className="hover:text-emerald-700">Masuk</Link>
            <Link href="/register" className="hover:text-emerald-700">Daftar</Link>
          </nav>
        </div>
      </footer>
    </div>
  );
}
