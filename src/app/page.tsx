import Image from "next/image";
import Link from "next/link";
import { ArrowRight, MessageCircle } from "lucide-react";
import { BrandLogo } from "@/components/brand-logo";
import { LandingDemoSection } from "@/components/landing/landing-demo-section";
import { LandingFaq, type FaqItem } from "@/components/landing/landing-faq";
import { LandingHeroStage } from "@/components/landing/landing-hero-stage";
import { LandingNav } from "@/components/landing/landing-nav";
import { LandingReveal } from "@/components/landing/landing-reveal";
import { LandingRoleMatrix } from "@/components/landing/landing-role-matrix";
import { ThemeToggle } from "@/components/theme-toggle";

const FEATURES = [
  {
    index: "01",
    title: "Kasir cepat dan tahan gangguan sinyal",
    desc: "Pilih barang, terima Tunai, QRIS, Transfer, atau Debit dengan tombol nominal cepat dan kembalian otomatis. Pesanan bisa ditahan saat antrean ramai, lalu dicetak ke printer thermal 58/80mm atau dikirim lewat WhatsApp.",
    meta: "Anti dobel-bayar · Harga grosir otomatis · Varian ukuran",
  },
  {
    index: "02",
    title: "Resep F&B dan peringatan stok bahan",
    desc: "Atur takaran susu, kopi, atau kemasan pada setiap menu. Saat terjual, stok bahan baku langsung terpotong sesuai resep, HPP ikut terhitung dari modal historis, dan kasir diperingatkan bila bahan tidak mencukupi.",
    meta: "Stok opname massal · Scan barcode kamera HP",
  },
  {
    index: "03",
    title: "Laporan untung bersih tanpa dobel-hitung",
    desc: "Belanja persediaan dan bahan baku dipisahkan dari beban operasional seperti listrik, sewa, dan gaji. Laporan laba/rugi dan arus kas tetap cocok dengan uang di laci, lengkap dengan batas hari WIB, WITA, atau WIT.",
    meta: "Ekspor CSV & PDF · Jam paling ramai · Produk lambat laku",
  },
  {
    index: "04",
    title: "Pelanggan, poin loyalitas, dan catatan bon",
    desc: "Simpan riwayat belanja pelanggan, tukar poin menjadi potongan langsung di kasir, catat cicilan piutang, dan kirim pengingat tagihan sopan melalui WhatsApp.",
    meta: "Saldo poin otomatis · Sisa hutang terlihat jelas",
  },
  {
    index: "05",
    title: "Shift kasir dan tutup kas harian",
    desc: "Catat modal awal laci saat buka toko, pisahkan uang masuk tunai dari non-tunai, lalu hitung uang fisik di akhir shift untuk melihat selisih lebih atau kurang secara langsung.",
    meta: "Rekap siap cetak · Riwayat tutup shift",
  },
];

const STEPS = [
  {
    num: "01",
    title: "Buat akun dan nama usaha",
    desc: "Masuk dengan email atau akun Google, isi nama warung atau toko, dan pilih zona waktu usaha.",
  },
  {
    num: "02",
    title: "Masukkan produk pertama",
    desc: "Tambahkan barang satu per satu, unggah massal lewat file CSV, atau susun resep bahan untuk menu kedai kopi.",
  },
  {
    num: "03",
    title: "Catat penjualan dan cek untung",
    desc: "Mulai transaksi di kasir, kirim struk lewat WhatsApp atau cetak, lalu pantau untung bersih setiap hari.",
  },
];

const BUSINESS_TYPES = [
  {
    name: "Warung dan kelontong",
    note: "Scan barcode kamera HP, pengingat stok menipis, dan buku bon pelanggan.",
  },
  {
    name: "Kedai kopi dan kafe",
    note: "Varian ukuran, pemotongan bahan resep otomatis, dan HPP tanpa menebak.",
  },
  {
    name: "Retail dan toko harian",
    note: "Harga grosir otomatis, cetak label barcode, dan stok opname massal.",
  },
  {
    name: "Usaha multi-cabang",
    note: "Pindah cabang dari satu akun dengan hak akses staf terpisah rapat.",
  },
];

const FAQS: FaqItem[] = [
  {
    q: "Apakah nyaman dipakai dari HP Android biasa?",
    a: "Ya. Tampilan dirancang ringan dengan tombol ramah sentuhan dan daftar kartu ringkas di layar kecil. Tersedia pula aplikasi Android serta opsi tambah ke layar utama HP.",
  },
  {
    q: "Apakah ada biaya untuk mulai mencoba?",
    a: "Tidak ada. Anda dapat langsung mendaftar dan mencatat penjualan pertama tanpa kartu kredit.",
  },
  {
    q: "Bagaimana jika kasir mengetuk tombol Bayar dua kali saat sinyal lemah?",
    a: "Setiap transaksi dilindungi pengaman checkout ganda agar satu penjualan tidak memotong stok atau tercatat dua kali.",
  },
  {
    q: "Apakah belanja stok membuat untung bersih terpotong dua kali?",
    a: "Tidak. Pembelian persediaan atau bahan baku dipisahkan dari beban operasional sehingga hanya masuk arus kas, sedangkan laba/rugi dihitung dari modal barang yang terjual.",
  },
  {
    q: "Apakah data toko saya terpisah dari usaha lain?",
    a: "Ya. Akses data dibatasi ketat di sisi server dan basis data berdasarkan usaha aktif serta 5 peran anggota yang Anda atur.",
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
        {/* Scene Hero: calm generated counter photo on right, text on open left, product preview rising from bottom */}
        <section className="lp-hero-scene relative overflow-hidden border-b lp-border">
          {/* Background Hero Scene Photo (dark-mode full editorial scene; light-mode softly masked) */}
          <div className="pointer-events-none absolute inset-x-0 top-0 h-[560px] overflow-hidden sm:h-[640px]" aria-hidden="true">
            <Image
              src="/images/hero-counter.jpg"
              alt=""
              fill
              priority
              sizes="100vw"
              className="lp-hero-img object-cover object-[72%_center]"
              style={{
                maskImage: "linear-gradient(to bottom, #000 58%, transparent 100%)",
                WebkitMaskImage: "linear-gradient(to bottom, #000 58%, transparent 100%)",
              }}
            />
            {/* Ensure calm left reading surface across both themes */}
            <div
              className="absolute inset-0"
              style={{
                background:
                  "linear-gradient(90deg, var(--lp-bg) 0%, var(--lp-bg) 38%, transparent 72%)",
              }}
            />
            {/* Gentle top vignette in dark mode so corner blends softly beneath sticky nav */}
            <div className="lp-hero-top-vignette absolute inset-0" />
            <div
              className="absolute inset-x-0 bottom-0 h-44"
              style={{
                background: "linear-gradient(to top, var(--lp-bg) 0%, transparent 100%)",
              }}
            />
          </div>

          <div className="relative mx-auto max-w-6xl px-6 pt-16 sm:pt-24">
            {/* Calm Left-Aligned Headline Block */}
            <div className="max-w-2xl space-y-6">
              <h1 className="lp-enter lp-enter-1 text-[36px] font-medium leading-[1.05] tracking-[-0.025em] lp-ink sm:text-[56px] sm:tracking-[-0.03em]">
                Tahu untung bersih usahamu tiap hari
              </h1>

              <p className="lp-enter lp-enter-2 max-w-[36rem] text-[18px] leading-[1.55] lp-ink-2 sm:text-[19px]">
                Aplikasi kasir, stok bahan baku, pengeluaran, dan laporan keuangan untuk warung, toko retail, dan kedai kopi di Indonesia
              </p>

              <div className="lp-enter lp-enter-3 flex flex-wrap items-center gap-3 pt-2">
                <Link
                  href="/register"
                  className="lp-btn-primary inline-flex h-12 items-center justify-center gap-2 px-6 text-[14px]"
                >
                  Daftar gratis
                  <ArrowRight className="h-4 w-4 stroke-[1.5]" aria-hidden="true" />
                </Link>
                <a
                  href="#demo"
                  className="lp-btn-secondary inline-flex h-12 items-center justify-center px-6 text-[14px]"
                >
                  Lihat demo
                </a>
              </div>
            </div>

            {/* Product preview rising from the bottom edge of the hero scene */}
            <div className="lp-enter lp-enter-4 mt-12 pb-12 sm:mt-16 sm:pb-16">
              <LandingHeroStage />
            </div>
          </div>
        </section>

        {/* Demo Video & Live POS Simulator */}
        <section id="demo" className="mx-auto max-w-6xl scroll-mt-20 px-6 py-20 sm:py-24">
          <LandingReveal>
            <LandingDemoSection />
          </LandingReveal>
        </section>

        {/* Editorial Hairline-Ruled Feature List (replaces bento grid) */}
        <section id="fitur" className="border-y lp-border py-20 sm:py-24">
          <div className="mx-auto max-w-6xl px-6">
            <LandingReveal className="max-w-2xl space-y-2">
              <p className="font-mono text-[12px] lp-muted">Fitur utama</p>
              <h2 className="text-balance text-[28px] font-medium leading-[1.15] tracking-[-0.02em] lp-ink sm:text-[36px]">
                Dibuat untuk urusan harian di meja kasir
              </h2>
            </LandingReveal>

            <div className="mt-12 divide-y border-y lp-border">
              {FEATURES.map((feat, idx) => (
                <LandingReveal key={feat.index} delayMs={idx * 40}>
                  <div className="grid gap-4 py-8 md:grid-cols-12 md:items-start md:gap-8">
                    <span className="font-mono text-[12px] tabular-nums lp-muted md:col-span-1 md:pt-1.5">
                      {feat.index}
                    </span>
                    <h3 className="text-balance text-[19px] font-medium leading-[1.3] lp-ink md:col-span-4">
                      {feat.title}
                    </h3>
                    <div className="space-y-2 md:col-span-7">
                      <p className="max-w-2xl text-[15px] leading-[1.6] lp-ink-2">
                        {feat.desc}
                      </p>
                      <p className="font-mono text-[12px] lp-muted">{feat.meta}</p>
                    </div>
                  </div>
                </LandingReveal>
              ))}
            </div>

            {/* Interactive 5-Role Matrix */}
            <LandingReveal delayMs={60} className="mt-16">
              <div className="space-y-6">
                <div className="max-w-xl space-y-2">
                  <p className="font-mono text-[12px] lp-muted">Tim dan hak akses</p>
                  <h3 className="text-[24px] font-medium leading-[1.2] tracking-[-0.015em] lp-ink sm:text-[28px]">
                    Lima peran untuk menjaga kasir dan laporan tetap rapi
                  </h3>
                </div>
                <LandingRoleMatrix />
              </div>
            </LandingReveal>
          </div>
        </section>

        {/* Three Steps */}
        <section id="cara-kerja" className="mx-auto max-w-6xl scroll-mt-20 px-6 py-20 sm:py-24">
          <LandingReveal className="max-w-xl space-y-2">
            <p className="font-mono text-[12px] lp-muted">Cara mulai</p>
            <h2 className="text-[28px] font-medium leading-[1.15] tracking-[-0.02em] lp-ink sm:text-[36px]">
              Tiga langkah sampai transaksi pertama
            </h2>
          </LandingReveal>

          <div className="mt-12 grid gap-10 border-t lp-border pt-10 md:grid-cols-3 md:gap-8">
            {STEPS.map((s, idx) => (
              <LandingReveal key={s.num} delayMs={idx * 50}>
                <div className="space-y-3">
                  <p className="font-mono text-[12px] tabular-nums lp-accent-ink">{s.num}</p>
                  <h3 className="text-[18px] font-medium leading-[1.3] lp-ink">{s.title}</h3>
                  <p className="text-[15px] leading-[1.6] lp-ink-2">{s.desc}</p>
                </div>
              </LandingReveal>
            ))}
          </div>
        </section>

        {/* Supported Business Types */}
        <section className="border-y lp-border py-12">
          <div className="mx-auto max-w-6xl px-6">
            <div className="grid gap-8 sm:grid-cols-2 lg:grid-cols-4">
              {BUSINESS_TYPES.map((bt) => (
                <div key={bt.name} className="space-y-1.5">
                  <h3 className="text-[15px] font-medium lp-ink">{bt.name}</h3>
                  <p className="text-[13px] leading-[1.55] lp-muted">{bt.note}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* FAQ & Support */}
        <section id="faq" className="mx-auto max-w-3xl scroll-mt-20 px-6 py-20 sm:py-24">
          <LandingReveal>
            <div className="mb-10 space-y-2">
              <p className="font-mono text-[12px] lp-muted">Pertanyaan umum</p>
              <h2 className="text-[28px] font-medium leading-[1.15] tracking-[-0.02em] lp-ink sm:text-[36px]">
                Hal yang sering ditanyakan
              </h2>
            </div>

            <LandingFaq items={FAQS} />
          </LandingReveal>

          <LandingReveal delayMs={40}>
            <div className="mt-12 flex flex-col items-start justify-between gap-4 border-t lp-border pt-8 sm:flex-row sm:items-center">
              <div className="space-y-1">
                <p className="text-[15px] font-medium lp-ink">
                  Butuh bantuan menyiapkan toko pertama
                </p>
                <p className="text-[14px] lp-ink-2">
                  Hubungi tim lewat WhatsApp di{" "}
                  <span className="font-mono tabular-nums">+62 821-3904-831</span>
                </p>
              </div>
              <a
                href="https://wa.me/628213904831?text=Halo%20Usaha%20Pintar%20OS%2C%20saya%20mau%20tanya%20tentang%20aplikasi."
                target="_blank"
                rel="noopener noreferrer"
                className="lp-btn-secondary inline-flex h-10 shrink-0 items-center gap-2 px-4 text-[14px]"
              >
                <MessageCircle className="h-4 w-4 stroke-[1.5]" aria-hidden="true" />
                WhatsApp support
              </a>
            </div>
          </LandingReveal>
        </section>

        {/* Calm Closing CTA */}
        <section className="border-t lp-border py-20 sm:py-24">
          <div className="mx-auto max-w-6xl px-6">
            <LandingReveal>
              <div className="flex flex-col items-start justify-between gap-8 md:flex-row md:items-end">
                <div className="max-w-xl space-y-3">
                  <h2 className="text-[32px] font-medium leading-[1.1] tracking-[-0.025em] lp-ink sm:text-[44px]">
                    Mulai catat usaha dengan rapi hari ini
                  </h2>
                  <p className="text-[16px] leading-[1.6] lp-ink-2">
                    Daftar gratis, tambahkan produk pertama, dan lihat untung bersih langsung dari HP
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-3">
                  <Link
                    href="/register"
                    className="lp-btn-primary inline-flex h-12 items-center gap-2 px-6 text-[14px]"
                  >
                    Daftar gratis
                    <ArrowRight className="h-4 w-4 stroke-[1.5]" aria-hidden="true" />
                  </Link>
                  <Link
                    href="/login"
                    className="lp-btn-secondary inline-flex h-12 items-center px-6 text-[14px]"
                  >
                    Masuk
                  </Link>
                </div>
              </div>
            </LandingReveal>
          </div>
        </section>
      </main>

      <footer className="border-t lp-border">
        <div className="mx-auto grid max-w-6xl gap-8 px-6 py-12 sm:grid-cols-2 lg:grid-cols-4">
          <div className="space-y-3 sm:col-span-2 lg:col-span-1">
            <BrandLogo className="h-6 w-auto object-contain" sizes="140px" />
            <p className="text-[13px] leading-[1.55] lp-muted">
              Aplikasi kasir, stok barang, dan laporan untung bersih untuk UMKM Indonesia
            </p>
            <div className="pt-1 sm:hidden">
              <ThemeToggle />
            </div>
          </div>

          <div className="space-y-3 text-[13px]">
            <p className="font-medium lp-ink">Produk</p>
            <ul className="space-y-2 lp-muted">
              <li><a href="#demo" className="transition-colors hover:opacity-80">Video demo</a></li>
              <li><a href="#fitur" className="transition-colors hover:opacity-80">Fitur utama</a></li>
              <li><a href="#cara-kerja" className="transition-colors hover:opacity-80">Cara mulai</a></li>
              <li><a href="#faq" className="transition-colors hover:opacity-80">FAQ</a></li>
            </ul>
          </div>

          <div className="space-y-3 text-[13px]">
            <p className="font-medium lp-ink">Akun</p>
            <ul className="space-y-2 lp-muted">
              <li><Link href="/register" className="transition-colors hover:opacity-80">Daftar gratis</Link></li>
              <li><Link href="/login" className="transition-colors hover:opacity-80">Masuk</Link></li>
              <li><Link href="/forgot-password" className="transition-colors hover:opacity-80">Lupa kata sandi</Link></li>
            </ul>
          </div>

          <div className="space-y-3 text-[13px]">
            <p className="font-medium lp-ink">Legal dan bantuan</p>
            <ul className="space-y-2 lp-muted">
              <li><Link href="/about" className="transition-colors hover:opacity-80">Tentang kami</Link></li>
              <li><Link href="/privacy" className="transition-colors hover:opacity-80">Kebijakan privasi</Link></li>
              <li><Link href="/terms" className="transition-colors hover:opacity-80">Syarat dan ketentuan</Link></li>
              <li>
                <a
                  href="https://wa.me/628213904831"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="font-mono lp-accent-ink hover:underline"
                >
                  +62 821-3904-831
                </a>
              </li>
            </ul>
          </div>
        </div>

        <div className="border-t lp-border px-6 py-4 text-center text-[12px] lp-muted">
          © {new Date().getFullYear()} Usaha Pintar OS
        </div>
      </footer>
    </div>
  );
}
