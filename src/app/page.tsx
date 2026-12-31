import type { Metadata } from "next";
import { IBM_Plex_Mono } from "next/font/google";
import Image from "next/image";
import Link from "next/link";
import { MessageCircle } from "lucide-react";
import {
  LandingBelowFold,
  LandingClosingFold,
} from "@/components/landing/landing-below-fold";
import { LandingCurrentYear } from "@/components/landing/landing-current-year";
import { LandingFaq, type FaqItem } from "@/components/landing/landing-faq";
import { LandingNav } from "@/components/landing/landing-nav";
import { LandingReceiptHero } from "@/components/landing/landing-receipt-hero";
import { LandingScrollTape } from "@/components/landing/landing-scroll-tape";
import { LandingStickyCta } from "@/components/landing/landing-sticky-cta";
import { LandingTrackedLink } from "@/components/landing/landing-tracked-link";

const ibmPlexMono = IBM_Plex_Mono({
  variable: "--font-ibm-plex-mono",
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  display: "swap",
});

const SITE_URL =
  process.env.NEXT_PUBLIC_APP_URL || "https://usahapintaros.vercel.app";

export const metadata: Metadata = {
  title: {
    absolute: "Usaha Pintar OS | Aplikasi Kasir UMKM dan Stok Kedai Kopi",
  },
  description:
    "Aplikasi kasir UMKM untuk warung, toko retail, dan stok kedai kopi. Catat penjualan, bahan baku, pengeluaran, dan lihat untung bersih dari HP. Daftar gratis tanpa kartu kredit.",
  alternates: {
    canonical: "/",
  },
  openGraph: {
    type: "website",
    locale: "id_ID",
    url: SITE_URL,
    siteName: "Usaha Pintar OS",
    title: "Usaha Pintar OS | Aplikasi Kasir UMKM dan Stok Kedai Kopi",
    description:
      "Aplikasi kasir UMKM untuk warung, toko retail, dan stok kedai kopi. Catat penjualan, bahan baku, dan untung bersih dari HP.",
    images: [
      {
        url: "/opengraph-image",
        width: 1200,
        height: 630,
        alt: "Usaha Pintar OS, aplikasi kasir UMKM dan stok kedai kopi",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "Usaha Pintar OS | Aplikasi Kasir UMKM dan Stok Kedai Kopi",
    description:
      "Catat penjualan, stok bahan baku, pengeluaran, dan untung bersih usahamu tiap hari dari HP.",
    images: ["/opengraph-image"],
  },
};

const FAQS: FaqItem[] = [
  {
    q: "Apakah nyaman dipakai dari HP Android biasa?",
    a: "Ya. Tampilan dibuat ringan dengan target sentuh besar dan daftar ringkas di layar kecil. Kamu juga bisa menambahkannya ke layar utama HP lewat Chrome.",
  },
  {
    q: "Apakah ada biaya untuk mulai mencoba?",
    a: "Untuk saat ini gratis sepenuhnya. Kamu bisa memakai semua fitur kasir, stok, laporan, dan pengaturan tim tanpa kartu kredit.",
  },
  {
    q: "Bagaimana kalau kasir mengetuk tombol Bayar dua kali saat sinyal lemah?",
    a: "Saat jari tidak sengaja mengetuk dua kali atau sinyal putus-nyambung, aplikasi otomatis mengenali kalau itu pesanan yang sama. Jadi satu penjualan hanya tercatat sekali dan stok produk utama tidak terpotong dua kali.",
  },
  {
    q: "Apakah belanja stok membuat untung bersih terpotong dua kali?",
    a: "Tidak. Pembelian persediaan atau bahan baku dipisahkan dari beban operasional sehingga hanya tampil di arus kas. Laporan untung bersih memakai modal barang yang terjual.",
  },
  {
    q: "Apakah data toko saya terpisah dari usaha lain?",
    a: "Ya. Data dibatasi di server dan basis data mengikuti usaha yang aktif serta lima peran anggota yang kamu atur.",
  },
];

const jsonLd = [
  {
    "@context": "https://schema.org",
    "@type": "SoftwareApplication",
    name: "Usaha Pintar OS",
    applicationCategory: "BusinessApplication",
    operatingSystem: "Web, Android, iOS",
    description:
      "Aplikasi kasir UMKM untuk warung, toko retail, dan stok kedai kopi. Catat penjualan, pengeluaran, dan untung bersih dari HP.",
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
    sameAs: ["https://www.instagram.com/usahapintaros"],
  },
];

export default function LandingPage() {
  return (
    <div
      className={`${ibmPlexMono.variable} lp-story-shell flex min-h-screen flex-col`}
    >
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />

      <LandingScrollTape />
      <LandingNav />

      <main className="flex-1">
        {/* 1. Hero: Giant headline immediately visible + interactive 58mm thermal receipt */}
        <section
          id="hero"
          className="lp-anchor relative border-b border-[#142033]/12 bg-[#F2F6F4] pt-8 pb-16 sm:pt-12 sm:pb-20 lg:pt-16 lg:pb-24"
        >
          <div className="mx-auto grid max-w-6xl gap-10 px-4 sm:px-6 lg:grid-cols-12 lg:items-center lg:gap-12 lg:px-8">
            {/* Headline & Primary CTA: immediately painted at opacity 1 */}
            <div className="space-y-6 lg:col-span-7">
              <h1 className="lp-headline-giant text-[#142033] text-balance">
                Tahu untung bersih usahamu tiap hari
              </h1>

              <p className="lp-body-copy text-[#475569]">
                Aplikasi kasir UMKM untuk mencatat penjualan, stok kedai kopi atau warung, dan untung bersih langsung dari HP Android biasa.
              </p>

              <div className="flex flex-wrap items-center gap-3 pt-1">
                <LandingTrackedLink
                  href="/register"
                  eventName="cta_register_hero"
                  location="hero"
                  className="lp-cta-primary"
                >
                  Daftar gratis
                </LandingTrackedLink>
                <LandingTrackedLink
                  href="#sehari"
                  eventName="cta_demo_hero"
                  location="hero"
                  className="lp-cta-secondary"
                >
                  Lihat demo
                </LandingTrackedLink>
              </div>

              <p className="text-[13px] font-medium text-[#475569]">
                Gratis untuk mulai. Tanpa kartu kredit.
              </p>
            </div>

            {/* Interactive 58mm thermal receipt (top visible in mobile first screen) */}
            <div className="lg:col-span-5">
              <LandingReceiptHero />
            </div>
          </div>
        </section>

        {/* Sections 2 to 8 dynamically loaded for lighter initial JS */}
        <LandingBelowFold />

        {/* 9. FAQ */}
        <section
          id="faq"
          className="lp-anchor lp-section-space mx-auto max-w-3xl px-4 sm:px-6"
        >
          <div className="mb-10 space-y-3">
            <h2 className="lp-section-title text-[#142033]">
              Pertanyaan yang sering ditanyakan
            </h2>
          </div>

          <LandingFaq items={FAQS} />

          <div className="mt-10 flex flex-col items-start justify-between gap-4 border-t border-[#142033]/14 pt-8 sm:flex-row sm:items-center">
            <div className="space-y-1">
              <p className="text-[15px] font-semibold text-[#142033]">
                Masih ragu cara mulai?
              </p>
              <p className="text-[14px] text-[#475569] tabular-nums">
                Hubungi tim di WhatsApp +62 821-3904-831 atau ikuti @usahapintaros di Instagram.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-3 sm:shrink-0">
              <LandingTrackedLink
                href="https://wa.me/628213904831?text=Halo%20Usaha%20Pintar%20OS%2C%20saya%20mau%20tanya%20tentang%20aplikasi."
                eventName="cta_whatsapp_faq"
                location="faq"
                external
                className="lp-cta-secondary gap-2"
              >
                <MessageCircle className="h-4 w-4 stroke-[1.75]" aria-hidden="true" />
                Chat WhatsApp
              </LandingTrackedLink>
              <LandingTrackedLink
                href="https://www.instagram.com/usahapintaros"
                eventName="cta_instagram_faq"
                location="faq"
                external
                className="lp-cta-secondary gap-2"
              >
                <svg
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.75"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  className="h-4 w-4 shrink-0"
                  aria-hidden="true"
                >
                  <rect width="20" height="20" x="2" y="2" rx="5" ry="5" />
                  <circle cx="12" cy="12" r="4" />
                  <circle cx="17.5" cy="6.5" r="0.75" fill="currentColor" stroke="none" />
                </svg>
                Instagram
              </LandingTrackedLink>
            </div>
          </div>
        </section>

        {/* 10. Closing Torn Receipt CTA */}
        <LandingClosingFold />
      </main>

      {/* Footer preserves all existing routes & WhatsApp link; extra bottom padding prevents sticky mobile CTA overlap */}
      <footer className="border-t border-[#142033]/12 bg-[#F2F6F4] pb-24 md:pb-0">
        <div className="mx-auto grid max-w-6xl gap-8 px-4 py-12 sm:grid-cols-2 sm:px-6 lg:grid-cols-4 lg:px-8">
          <div className="space-y-3 sm:col-span-2 lg:col-span-1">
            <Image
              src="/logo.png"
              alt="Usaha Pintar OS"
              width={640}
              height={146}
              sizes="140px"
              className="h-6 w-auto object-contain"
            />
            <p className="text-[13px] leading-relaxed text-[#475569]">
              Aplikasi kasir UMKM untuk warung, toko retail, dan kedai kopi di Indonesia.
            </p>
          </div>

          <div className="space-y-3 text-[14px]">
            <p className="font-semibold text-[#142033]">Navigasi</p>
            <ul className="space-y-1 text-[#475569]">
              <li><a href="#sehari" className="inline-flex min-h-[36px] items-center hover:text-[#142033]">Sehari di kedaimu</a></li>
              <li><a href="#kalkulator" className="inline-flex min-h-[36px] items-center hover:text-[#142033]">Kalkulator untung</a></li>
              <li><a href="#laporan" className="inline-flex min-h-[36px] items-center hover:text-[#142033]">Laporan</a></li>
              <li><a href="#peran" className="inline-flex min-h-[36px] items-center hover:text-[#142033]">Peran</a></li>
              <li><a href="#faq" className="inline-flex min-h-[36px] items-center hover:text-[#142033]">FAQ</a></li>
            </ul>
          </div>

          <div className="space-y-3 text-[14px]">
            <p className="font-semibold text-[#142033]">Akun</p>
            <ul className="space-y-1 text-[#475569]">
              <li><Link href="/register" className="inline-flex min-h-[36px] items-center hover:text-[#142033]">Daftar gratis</Link></li>
              <li><Link href="/login" className="inline-flex min-h-[36px] items-center hover:text-[#142033]">Masuk</Link></li>
              <li><Link href="/forgot-password" className="inline-flex min-h-[36px] items-center hover:text-[#142033]">Lupa kata sandi</Link></li>
            </ul>
          </div>

          <div className="space-y-3 text-[14px]">
            <p className="font-semibold text-[#142033]">Informasi dan bantuan</p>
            <ul className="space-y-1 text-[#475569]">
              <li><Link href="/about" className="inline-flex min-h-[36px] items-center hover:text-[#142033]">Tentang kami</Link></li>
              <li><Link href="/privacy" className="inline-flex min-h-[36px] items-center hover:text-[#142033]">Kebijakan privasi</Link></li>
              <li><Link href="/terms" className="inline-flex min-h-[36px] items-center hover:text-[#142033]">Syarat dan ketentuan</Link></li>
              <li>
                <LandingTrackedLink
                  href="https://wa.me/628213904831"
                  eventName="cta_whatsapp_footer"
                  location="footer"
                  external
                  className="inline-flex min-h-[36px] items-center font-semibold text-[#047857] hover:underline tabular-nums"
                >
                  WhatsApp +62 821-3904-831
                </LandingTrackedLink>
              </li>
              <li>
                <LandingTrackedLink
                  href="https://www.instagram.com/usahapintaros"
                  eventName="cta_instagram_footer"
                  location="footer"
                  external
                  className="inline-flex min-h-[36px] items-center font-semibold text-[#047857] hover:underline"
                >
                  Instagram @usahapintaros
                </LandingTrackedLink>
              </li>
            </ul>
          </div>
        </div>

        <div className="border-t border-[#142033]/12 px-4 py-4 text-center text-[12px] text-[#475569]">
          © <LandingCurrentYear buildYear={new Date().getFullYear()} /> Usaha Pintar OS
        </div>
      </footer>

      <LandingStickyCta />
    </div>
  );
}
