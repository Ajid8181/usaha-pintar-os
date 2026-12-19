import type { Metadata, Viewport } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
  display: "swap",
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
  display: "swap",
});

const SITE_URL =
  process.env.NEXT_PUBLIC_APP_URL || "https://usaha-pintar-os.vercel.app";

export const viewport: Viewport = {
  themeColor: "#059669",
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
  manifest: "/manifest.webmanifest",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="id"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col bg-slate-50 text-slate-900">
        {children}
      </body>
    </html>
  );
}
