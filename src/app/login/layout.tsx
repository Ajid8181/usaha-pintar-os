import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Masuk ke Akun",
  description: "Masuk ke Usaha Pintar OS untuk memantau penjualan, stok, dan untung bersih usaha Anda.",
  robots: { index: false, follow: false },
};

export default function LoginLayout({ children }: { children: React.ReactNode }) {
  return children;
}
