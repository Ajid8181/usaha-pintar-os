import Link from "next/link";
import {
  ArrowRight,
  Barcode,
  Calculator,
  MessageCircle,
  PlayCircle,
  Printer,
  ShieldCheck,
  Store,
  Users,
} from "lucide-react";
import { BrandLogo } from "@/components/brand-logo";
import { LandingDemoSection } from "@/components/landing/landing-demo-section";
import { LandingFaq, type FaqItem } from "@/components/landing/landing-faq";
import { LandingHeroStage } from "@/components/landing/landing-hero-stage";
import { LandingNav } from "@/components/landing/landing-nav";
import { LandingReveal } from "@/components/landing/landing-reveal";
import { LandingRoleMatrix } from "@/components/landing/landing-role-matrix";
import { ThemeToggle } from "@/components/theme-toggle";

const STEPS = [
  {
    num: "01",
    duration: "~1 menit",
    title: "Buat akun & nama usaha",
    desc: "Masuk dengan email atau akun Google, isi nama warung atau toko, dan pilih zona waktu (WIB, WITA, atau WIT).",
  },
  {
    num: "02",
    duration: "~2 menit",
    title: "Tambahkan produk pertama",
    desc: "Input barang satu per satu, unggah lewat CSV, atau isi resep bahan baku untuk menu kedai kopi dan kuliner.",
  },
  {
    num: "03",
    duration: "Langsung jalan",
    title: "Layani pembeli & cek untung",
    desc: "Proses pembayaran Tunai, QRIS, atau Transfer, kirim struk lewat WhatsApp, dan pantau untung bersih setiap hari.",
  },
];

const BUSINESS_TYPES = [
  {
    name: "Warung & Kelontong",
    note: "Scan barcode dari kamera HP, pengingat stok menipis, dan buku bon pelanggan.",
  },
  {
    name: "Kedai Kopi & Kafe",
    note: "Varian ukuran, resep bahan baku otomatis, dan hitung HPP tanpa nebak.",
  },
  {
    name: "Retail & Toko Harian",
    note: "Harga grosir otomatis, cetak label barcode, dan stok opname massal cepat.",
  },
  {
    name: "Usaha Multi-Cabang",
    note: "Pindah cabang dari satu akun dengan hak akses staf yang terpisah rapat.",
  },
];

const FAQS: FaqItem[] = [
  {
    q: "Apakah nyaman dipakai dari HP Android biasa?",
    a: "Ya. Usaha Pintar OS dirancang ringan dengan tombol ramah sentuhan dan mode kartu khusus di layar kecil. Tersedia juga aplikasi Android dan bisa ditambahkan ke layar utama HP.",
  },
  {
    q: "Apakah ada biaya untuk mulai mencoba?",
    a: "Tidak ada. Anda bisa langsung mendaftar dan mencatat penjualan pertama tanpa kartu kredit.",
  },
  {
    q: "Bagaimana jika kasir mengetuk tombol Bayar dua kali saat sinyal lemah?",
    a: "Setiap checkout dilindungi pengaman transaksi ganda agar satu penjualan tidak memotong stok atau tercatat dua kali.",
  },
  {
    q: "Apakah belanja stok membuat untung bersih terpotong dua kali?",
    a: "Tidak. Pembelian persediaan atau bahan baku dipisahkan dari beban operasional: hanya masuk arus kas, sementara laba/rugi dihitung dari modal barang yang benar-benar terjual.",
  },
  {
    q: "Apakah data toko saya aman dan terpisah dari usaha lain?",
    a: "Ya. Akses data dipisahkan ketat di sisi server dan basis data berdasarkan usaha aktif serta 5 peran anggota yang Anda atur sendiri.",
  },
];

const SITE_URL =
  process.env.NEXT_PUBLIC_APP_URL || "https://usahapintaros.vercel.app";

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
    <div className="landing-shell flex min-h-screen flex-col">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />

      <LandingNav />

      <main className="flex-1">
        {/* Asymmetric Editorial Hero */}
        <section className="relative overflow-hidden border-b landing-hairline">
          <div className="landing-grid-bg pointer-events-none absolute inset-0" aria-hidden="true" />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -top-24 right-[-10%] h-[420px] w-[520px] rounded-full bg-emerald-500/12 blur-[100px]"
          />

          <div className="relative mx-auto grid max-w-6xl items-center gap-12 px-4 pt-12 pb-16 sm:px-6 md:pt-16 md:pb-20 lg:grid-cols-12 lg:gap-10">
            {/* Left Copy Column */}
            <div className="space-y-6 lg:col-span-7">
              <div className="landing-enter landing-enter-1 inline-flex items-center gap-2.5 rounded-full border landing-hairline landing-surface-subtle px-3.5 py-1.5 font-mono text-[11px] font-semibold uppercase tracking-[0.12em]">
                <span className="relative flex h-2 w-2" aria-hidden="true">
                  <span className="landing-live-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400" />
                  <span className="relative inline-flex h-2 w-2 rounded-full bg-emerald-500" />
                </span>
                <span className="landing-accent-ink">Kasir &amp; Keuangan UMKM</span>
              </div>

              <h1 className="landing-enter landing-enter-2 text-[2.15rem] font-extrabold leading-[1.08] tracking-[-0.038em] sm:text-5xl lg:text-[3.35rem]">
                Tahu untung bersih usahamu.{" "}
                <span className="landing-accent-ink whitespace-nowrap">Bukan kira-kira.</span>
              </h1>

              <p className="landing-enter landing-enter-3 max-w-xl text-base leading-relaxed landing-muted sm:text-lg">
                Catat penjualan dari HP, potong stok bahan otomatis, dan pisahkan belanja toko
                dari uang pribadi — rapi dalam satu layar yang mudah dipahami pemilik maupun kasir.
              </p>

              <div className="landing-enter landing-enter-4 flex flex-col gap-3 pt-1 sm:flex-row sm:items-center">
                <Link
                  href="/register"
                  className="btn-emerald-grad press-scale inline-flex h-12 items-center justify-center gap-2 rounded-xl px-6 text-sm"
                >
                  Mulai Gratis Sekarang
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Link>
                <a
                  href="#demo"
                  className="press-scale landing-surface inline-flex h-12 items-center justify-center gap-2 rounded-xl px-5 text-sm font-semibold transition hover:border-emerald-500/45"
                >
                  <PlayCircle className="h-4 w-4 landing-accent-ink" aria-hidden="true" />
                  Tonton Demo 24 Detik
                </a>
              </div>

              {/* Quiet capability proof strip (100% real features) */}
              <div className="landing-enter landing-enter-4 flex flex-wrap items-center gap-x-5 gap-y-2 border-t landing-hairline pt-5 text-xs font-medium landing-muted">
                <span className="inline-flex items-center gap-1.5">
                  <Printer className="h-3.5 w-3.5 landing-accent-ink" aria-hidden="true" />
                  Struk 58/80mm &amp; WA
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <Barcode className="h-3.5 w-3.5 landing-accent-ink" aria-hidden="true" />
                  Scan Barcode HP
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <Users className="h-3.5 w-3.5 landing-accent-ink" aria-hidden="true" />
                  5 Peran Tim
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <ShieldCheck className="h-3.5 w-3.5 landing-accent-ink" aria-hidden="true" />
                  WIB · WITA · WIT
                </span>
              </div>
            </div>

            {/* Right Interactive Product Stage */}
            <div className="landing-enter landing-enter-3 lg:col-span-5">
              <LandingHeroStage />
            </div>
          </div>
        </section>

        {/* Demo Video + Interactive Simulator */}
        <section id="demo" className="mx-auto max-w-6xl scroll-mt-20 px-4 py-16 sm:px-6 sm:py-20">
          <LandingReveal>
            <LandingDemoSection />
          </LandingReveal>
        </section>

        {/* Asymmetric Bento Features */}
        <section
          id="fitur"
          className="border-y landing-hairline py-16 sm:py-20"
        >
          <div className="mx-auto max-w-6xl px-4 sm:px-6">
            <LandingReveal className="max-w-2xl">
              <p className="font-mono text-xs font-semibold uppercase tracking-[0.14em] landing-accent-ink">
                Fitur Utama
              </p>
              <h2 className="mt-2 text-2xl font-extrabold tracking-[-0.03em] sm:text-4xl">
                Dirancang untuk realita kasir &amp; warung Indonesia.
              </h2>
              <p className="mt-3 text-sm leading-relaxed landing-muted sm:text-base">
                Bukan fitur ramai yang jarang dipakai. Setiap modul langsung membereskan masalah
                harian: selisih kembalian, stok habis mendadak, hingga laba yang tidak cocok dengan uang di laci.
              </p>
            </LandingReveal>

            <div className="mt-10 grid gap-5 lg:grid-cols-12">
              {/* Wide Tile: POS */}
              <LandingReveal className="lg:col-span-7">
                <article className="landing-surface landing-bento-card flex h-full flex-col justify-between p-6 sm:p-7">
                  <div className="max-w-lg space-y-2">
                    <p className="font-mono text-[11px] font-bold uppercase tracking-wider landing-accent-ink">
                      Kasir Cepat &amp; Aman
                    </p>
                    <h3 className="text-xl font-extrabold tracking-tight sm:text-2xl">
                      Nominal cepat, harga grosir otomatis, &amp; anti dobel-bayar.
                    </h3>
                    <p className="text-sm leading-relaxed landing-muted">
                      Terima Tunai, QRIS, Transfer, atau Debit. Tahan pesanan saat antrean padat,
                      lalu cetak struk thermal 58/80mm atau kirim via WhatsApp.
                    </p>
                  </div>

                  <div className="mt-6 flex flex-wrap items-center gap-2">
                    {["Tunai", "QRIS", "Transfer", "Uang Pas", "Rp50.000", "Tahan Order"].map((chip, i) => (
                      <span
                        key={chip}
                        className={`rounded-xl px-3 py-1.5 font-mono text-xs font-bold ${
                          i === 4
                            ? "border border-amber-500/40 bg-amber-500/15 text-amber-500"
                            : "landing-surface-subtle"
                        }`}
                      >
                        {chip}
                      </span>
                    ))}
                    <span className="ml-auto font-mono text-xs font-bold text-amber-500">
                      Kembali: Rp16.000
                    </span>
                  </div>
                </article>
              </LandingReveal>

              {/* Side Tile: BOM / Recipe */}
              <LandingReveal delayMs={70} className="lg:col-span-5">
                <article className="landing-surface landing-bento-card flex h-full flex-col justify-between p-6 sm:p-7">
                  <div className="space-y-2">
                    <p className="font-mono text-[11px] font-bold uppercase tracking-wider landing-accent-ink">
                      Resep F&amp;B (BOM)
                    </p>
                    <h3 className="text-xl font-extrabold tracking-tight">
                      1 cup terjual, bahan baku langsung terpotong.
                    </h3>
                    <p className="text-sm leading-relaxed landing-muted">
                      HPP dihitung dari resep, dan kasir diperingatkan sebelum menjual saat stok bahan kurang.
                    </p>
                  </div>

                  <div className="mt-5 space-y-2.5">
                    {[
                      { name: "Susu UHT", used: "-100 ml", pct: "30%", warn: true },
                      { name: "Biji Kopi House", used: "-18 g", pct: "72%", warn: false },
                      { name: "Cup 14oz + Lid", used: "-1 pcs", pct: "64%", warn: false },
                    ].map((row) => (
                      <div key={row.name} className="space-y-1 text-xs">
                        <div className="flex justify-between font-mono">
                          <span className="font-semibold">{row.name}</span>
                          <span className={row.warn ? "text-amber-500 font-bold" : "landing-accent-ink font-bold"}>
                            {row.used}
                          </span>
                        </div>
                        <div className="h-1.5 overflow-hidden rounded-full landing-surface-subtle">
                          <div
                            className={`h-full rounded-full ${row.warn ? "bg-amber-500" : "bg-emerald-500"}`}
                            style={{ width: row.pct }}
                          />
                        </div>
                      </div>
                    ))}
                  </div>
                </article>
              </LandingReveal>

              {/* 3 Balanced Tiles */}
              <LandingReveal delayMs={40} className="lg:col-span-4">
                <article className="landing-surface landing-bento-card flex h-full flex-col justify-between p-6">
                  <div className="space-y-2">
                    <p className="font-mono text-[11px] font-bold uppercase tracking-wider landing-accent-ink">
                      Anti Dobel-Hitung
                    </p>
                    <h3 className="text-lg font-extrabold tracking-tight">
                      Pisah belanja stok dari biaya rutin.
                    </h3>
                    <p className="text-sm leading-relaxed landing-muted">
                      Listrik dan gaji masuk Laba/Rugi; belanja bahan baku hanya masuk Arus Kas.
                    </p>
                  </div>
                  <div className="mt-5 space-y-2 font-mono text-xs">
                    <div className="flex items-center justify-between rounded-xl landing-surface-subtle px-3 py-2">
                      <span>Listrik &amp; Sewa</span>
                      <span className="font-bold text-rose-500">Laba/Rugi</span>
                    </div>
                    <div className="flex items-center justify-between rounded-xl border border-emerald-500/25 bg-emerald-500/10 px-3 py-2">
                      <span>Belanja Stok</span>
                      <span className="font-bold landing-accent-ink">Arus Kas</span>
                    </div>
                  </div>
                </article>
              </LandingReveal>

              <LandingReveal delayMs={100} className="lg:col-span-4">
                <article className="landing-surface landing-bento-card flex h-full flex-col justify-between p-6">
                  <div className="space-y-2">
                    <p className="font-mono text-[11px] font-bold uppercase tracking-wider landing-accent-ink">
                      Pelanggan &amp; Piutang
                    </p>
                    <h3 className="text-lg font-extrabold tracking-tight">
                      Poin loyalitas &amp; catatan bon rapi.
                    </h3>
                    <p className="text-sm leading-relaxed landing-muted">
                      Tukar poin jadi potongan di kasir, catat cicilan hutang, dan ingatkan lewat WhatsApp.
                    </p>
                  </div>
                  <div className="mt-5 rounded-xl landing-surface-subtle p-3 text-xs">
                    <div className="flex items-center justify-between">
                      <span className="font-bold">Ibu Sari</span>
                      <span className="rounded-full bg-amber-500/15 px-2 py-0.5 font-mono text-[10px] font-bold text-amber-500">
                        Sisa Rp75.000
                      </span>
                    </div>
                    <p className="mt-1 font-mono text-[11px] landing-muted">
                      48 poin aktif · 12 kunjungan
                    </p>
                  </div>
                </article>
              </LandingReveal>

              <LandingReveal delayMs={160} className="lg:col-span-4">
                <article className="landing-surface landing-bento-card flex h-full flex-col justify-between p-6">
                  <div className="space-y-2">
                    <p className="font-mono text-[11px] font-bold uppercase tracking-wider landing-accent-ink">
                      Shift &amp; Tutup Kas
                    </p>
                    <h3 className="text-lg font-extrabold tracking-tight">
                      Cocokkan uang laci tiap akhir hari.
                    </h3>
                    <p className="text-sm leading-relaxed landing-muted">
                      Catat modal awal, pisahkan tunai vs non-tunai, dan lihat selisih langsung saat tutup shift.
                    </p>
                  </div>
                  <div className="mt-5 flex items-center justify-between rounded-xl border border-emerald-500/25 bg-emerald-500/10 px-3.5 py-3 text-xs">
                    <span className="inline-flex items-center gap-1.5 font-semibold">
                      <Calculator className="h-4 w-4 landing-accent-ink" aria-hidden="true" />
                      Uang Fisik vs Sistem
                    </span>
                    <span className="font-mono font-extrabold landing-accent-ink">Selisih Rp0</span>
                  </div>
                </article>
              </LandingReveal>

              {/* Full-width Interactive Role Matrix */}
              <LandingReveal delayMs={60} className="lg:col-span-12">
                <article className="landing-surface landing-bento-card p-6 sm:p-8">
                  <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
                    <div className="max-w-xl space-y-1.5">
                      <p className="inline-flex items-center gap-1.5 font-mono text-[11px] font-bold uppercase tracking-wider landing-accent-ink">
                        <Store className="h-3.5 w-3.5" aria-hidden="true" />
                        Multi-Cabang &amp; 5 Peran Akses
                      </p>
                      <h3 className="text-xl font-extrabold tracking-tight sm:text-2xl">
                        Undang tim sesuai tugas — laporan tetap terkendali.
                      </h3>
                    </div>
                    <p className="text-xs landing-muted">
                      Ketuk peran untuk melihat batas akses aslinya.
                    </p>
                  </div>

                  <LandingRoleMatrix />
                </article>
              </LandingReveal>
            </div>
          </div>
        </section>

        {/* 3-Step Timeline */}
        <section id="cara-kerja" className="mx-auto max-w-6xl scroll-mt-20 px-4 py-16 sm:px-6 sm:py-20">
          <LandingReveal className="max-w-xl">
            <p className="font-mono text-xs font-semibold uppercase tracking-[0.14em] landing-accent-ink">
              Cara Mulai
            </p>
            <h2 className="mt-2 text-2xl font-extrabold tracking-[-0.03em] sm:text-4xl">
              Tiga langkah singkat sampai penjualan pertama.
            </h2>
          </LandingReveal>

          <div className="relative mt-10 grid gap-6 md:grid-cols-3">
            <div
              aria-hidden="true"
              className="pointer-events-none hidden border-t border-dashed landing-hairline md:block md:absolute md:top-7 md:left-12 md:right-12"
            />
            {STEPS.map((s, idx) => (
              <LandingReveal key={s.num} delayMs={idx * 90}>
                <div className="landing-surface relative h-full rounded-[22px] p-6">
                  <div className="flex items-center justify-between">
                    <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br from-emerald-500 to-emerald-400 font-mono text-sm font-extrabold text-emerald-950 shadow-md">
                      {s.num}
                    </span>
                    <span className="rounded-full landing-surface-subtle px-2.5 py-1 font-mono text-[11px] font-semibold landing-muted">
                      {s.duration}
                    </span>
                  </div>
                  <h3 className="mt-5 text-lg font-extrabold tracking-tight">{s.title}</h3>
                  <p className="mt-2 text-sm leading-relaxed landing-muted">{s.desc}</p>
                </div>
              </LandingReveal>
            ))}
          </div>
        </section>

        {/* Grounded Business Types Strip */}
        <section className="border-y landing-hairline py-12">
          <div className="mx-auto max-w-6xl px-4 sm:px-6">
            <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
              {BUSINESS_TYPES.map((bt) => (
                <div key={bt.name} className="space-y-1.5 border-l-2 border-emerald-500/50 pl-4">
                  <h3 className="text-sm font-extrabold tracking-tight">{bt.name}</h3>
                  <p className="text-xs leading-relaxed landing-muted">{bt.note}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* FAQ + Support */}
        <section id="faq" className="mx-auto max-w-4xl scroll-mt-20 px-4 py-16 sm:px-6 sm:py-20">
          <LandingReveal>
            <div className="mb-10 text-center">
              <p className="font-mono text-xs font-semibold uppercase tracking-[0.14em] landing-accent-ink">
                Pertanyaan Umum
              </p>
              <h2 className="mt-2 text-2xl font-extrabold tracking-[-0.03em] sm:text-4xl">
                Hal yang sering ditanyakan pemilik usaha.
              </h2>
            </div>

            <LandingFaq items={FAQS} />
          </LandingReveal>

          <LandingReveal delayMs={80}>
            <div className="landing-surface mt-12 flex flex-col items-start justify-between gap-5 rounded-[24px] p-6 sm:flex-row sm:items-center sm:p-8">
              <div className="space-y-1">
                <p className="text-base font-extrabold tracking-tight">
                  Butuh bantuan menyiapkan toko pertama?
                </p>
                <p className="text-sm landing-muted">
                  Hubungi tim kami langsung lewat WhatsApp di{" "}
                  <span className="font-mono font-semibold landing-accent-ink">
                    +62 821-3904-831
                  </span>
                  .
                </p>
              </div>
              <a
                href="https://wa.me/628213904831?text=Halo%20Usaha%20Pintar%20OS%2C%20saya%20mau%20tanya%20tentang%20aplikasi."
                target="_blank"
                rel="noopener noreferrer"
                className="press-scale inline-flex h-11 shrink-0 items-center gap-2 rounded-xl bg-emerald-600 px-5 text-sm font-semibold text-white transition hover:bg-emerald-700"
              >
                <MessageCircle className="h-4 w-4" aria-hidden="true" />
                Chat WhatsApp Support
              </a>
            </div>
          </LandingReveal>
        </section>

        {/* Closing Editorial CTA */}
        <section className="mx-auto max-w-6xl px-4 pb-16 sm:px-6 sm:pb-20">
          <LandingReveal>
            <div className="glass-hero relative overflow-hidden px-6 py-12 text-center text-white sm:px-10 sm:py-16">
              <div
                aria-hidden="true"
                className="landing-grid-bg pointer-events-none absolute inset-0 opacity-40"
              />
              <div className="relative mx-auto max-w-2xl space-y-5">
                <h2 className="text-2xl font-extrabold tracking-[-0.03em] sm:text-4xl">
                  Mulai rapi hari ini. Tahu untung bersih tiap malam.
                </h2>
                <p className="text-sm leading-relaxed text-emerald-100/85 sm:text-base">
                  Daftar dalam 1 menit, masukkan produk pertama, dan catat transaksi langsung dari HP Anda.
                </p>
                <div className="flex flex-col items-center justify-center gap-3 pt-2 sm:flex-row">
                  <Link
                    href="/register"
                    className="btn-emerald-grad press-scale inline-flex h-12 w-full items-center justify-center gap-2 rounded-xl px-7 text-sm sm:w-auto"
                  >
                    Daftar Gratis Sekarang
                    <ArrowRight className="h-4 w-4" aria-hidden="true" />
                  </Link>
                  <Link
                    href="/login"
                    className="press-scale inline-flex h-12 w-full items-center justify-center rounded-xl border border-white/25 bg-white/10 px-6 text-sm font-semibold text-white backdrop-blur transition hover:bg-white/15 sm:w-auto"
                  >
                    Masuk ke Akun
                  </Link>
                </div>
              </div>
            </div>
          </LandingReveal>
        </section>
      </main>

      <footer className="border-t landing-hairline">
        <div className="mx-auto grid max-w-6xl gap-8 px-4 py-10 sm:grid-cols-2 sm:px-6 lg:grid-cols-4">
          <div className="space-y-3 sm:col-span-2 lg:col-span-1">
            <BrandLogo className="h-7 w-auto object-contain" sizes="140px" />
            <p className="text-xs leading-relaxed landing-muted">
              Aplikasi kasir, stok barang, dan laporan untung bersih untuk UMKM Indonesia.
            </p>
            <div className="pt-1 sm:hidden">
              <ThemeToggle />
            </div>
          </div>

          <div className="space-y-2.5 text-xs">
            <p className="font-mono font-bold uppercase tracking-wider landing-muted">Produk</p>
            <ul className="space-y-2 font-medium">
              <li><a href="#demo" className="landing-muted hover:text-emerald-500">Video Demo</a></li>
              <li><a href="#fitur" className="landing-muted hover:text-emerald-500">Fitur Utama</a></li>
              <li><a href="#cara-kerja" className="landing-muted hover:text-emerald-500">Cara Mulai</a></li>
              <li><a href="#faq" className="landing-muted hover:text-emerald-500">FAQ</a></li>
            </ul>
          </div>

          <div className="space-y-2.5 text-xs">
            <p className="font-mono font-bold uppercase tracking-wider landing-muted">Akun</p>
            <ul className="space-y-2 font-medium">
              <li><Link href="/register" className="landing-muted hover:text-emerald-500">Daftar Gratis</Link></li>
              <li><Link href="/login" className="landing-muted hover:text-emerald-500">Masuk</Link></li>
              <li><Link href="/forgot-password" className="landing-muted hover:text-emerald-500">Lupa Kata Sandi</Link></li>
            </ul>
          </div>

          <div className="space-y-2.5 text-xs">
            <p className="font-mono font-bold uppercase tracking-wider landing-muted">Legal &amp; Bantuan</p>
            <ul className="space-y-2 font-medium">
              <li><Link href="/about" className="landing-muted hover:text-emerald-500">Tentang Kami</Link></li>
              <li><Link href="/privacy" className="landing-muted hover:text-emerald-500">Kebijakan Privasi</Link></li>
              <li><Link href="/terms" className="landing-muted hover:text-emerald-500">Syarat &amp; Ketentuan</Link></li>
              <li>
                <a
                  href="https://wa.me/628213904831"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="landing-accent-ink hover:underline"
                >
                  WA: +62 821-3904-831
                </a>
              </li>
            </ul>
          </div>
        </div>
        <div className="border-t landing-hairline px-4 py-4 text-center text-xs landing-muted">
          © {new Date().getFullYear()} Usaha Pintar OS. Semua hak dilindungi.
        </div>
      </footer>
    </div>
  );
}
