import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Daftar Gratis",
  description: "Buat akun Usaha Pintar OS gratis untuk mulai mencatat penjualan, stok, dan laba usaha Anda.",
  robots: { index: false, follow: false },
};

export default function RegisterLayout({ children }: { children: React.ReactNode }) {
  return children;
}
