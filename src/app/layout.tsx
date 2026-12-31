import type { Metadata, Viewport } from "next";
import { Geist_Mono, Plus_Jakarta_Sans } from "next/font/google";
import "./globals.css";

const plusJakarta = Plus_Jakarta_Sans({
  variable: "--font-jakarta",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700", "800"],
  display: "swap",
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
  display: "swap",
});

const SITE_URL =
  process.env.NEXT_PUBLIC_APP_URL || "https://usahapintaros.vercel.app";

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: dark)", color: "#04120D" },
    { media: "(prefers-color-scheme: light)", color: "#059669" },
  ],
  width: "device-width",
  initialScale: 1,
};

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: "Usaha Pintar OS — Catat Penjualan, Stok & Untung Bersih UMKM",
    template: "%s | Usaha Pintar OS",
  },
  description:
    "Tahu untung bersih warung, toko, atau kedai kopimu tiap hari tanpa buku catatan. Aplikasi kasir, stok barang, pengeluaran, dan laporan keuangan untuk UMKM Indonesia.",
  alternates: {
    canonical: "/",
  },
  openGraph: {
    type: "website",
    locale: "id_ID",
    url: SITE_URL,
    siteName: "Usaha Pintar OS",
    title: "Usaha Pintar OS — Catat Penjualan, Stok & Untung Bersih UMKM",
    description:
      "Aplikasi kasir, stok barang, pengeluaran, dan laporan untung bersih yang mudah dipakai dari HP untuk pemilik warung, toko, dan kedai kopi di Indonesia.",
    images: [
      {
        url: "/logo.png",
        width: 640,
        height: 146,
        alt: "Logo Usaha Pintar OS",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "Usaha Pintar OS — Aplikasi Kasir & Keuangan UMKM Indonesia",
    description:
      "Tahu untung bersih usahamu tiap hari dari HP. Mudah dipakai untuk warung, retail, kedai kopi, hingga multi-cabang.",
    images: ["/logo.png"],
  },
  verification: {
    google: [
      "LKecesHa0HNjrBa-Osl64SZkTf-yJ4n4aCSgeS_HuS8",
      "ebM1m1u1yqPAuyDH1Kq5ZwsLqdI1CPrXFneLtRGhe5Q",
    ],
  },
  manifest: "/manifest.webmanifest",
};

const THEME_INIT_SCRIPT = `(function(){try{var s=localStorage.getItem('upos_theme');var t=(s==='light'||s==='dark')?s:(window.matchMedia('(prefers-color-scheme: dark)').matches?'dark':'light');document.documentElement.setAttribute('data-theme',t);}catch(e){document.documentElement.setAttribute('data-theme','dark');}})();`;

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html
      lang="id"
      data-theme="dark"
      suppressHydrationWarning
      className={`${plusJakarta.variable} ${geistMono.variable} h-full antialiased`}
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: THEME_INIT_SCRIPT }} />
      </head>
      <body className="min-h-full flex flex-col">
        {children}
      </body>
    </html>
  );
}
