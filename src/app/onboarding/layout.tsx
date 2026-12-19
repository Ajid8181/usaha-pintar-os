import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Siapkan Usaha Pertama",
  description: "Langkah cepat untuk menyiapkan usaha, produk pertama, dan transaksi perdana Anda.",
  robots: { index: false, follow: false },
};

export default function OnboardingLayout({ children }: { children: React.ReactNode }) {
  return children;
}
