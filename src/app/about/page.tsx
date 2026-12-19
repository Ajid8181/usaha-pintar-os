import type { Metadata } from "next";
import Link from "next/link";
import Image from "next/image";
import { ArrowLeft, ArrowRight } from "lucide-react";

export const metadata: Metadata = {
  title: "Tentang Kami",
  description: "Mengenal misi Usaha Pintar OS membantu pemilik warung, toko, dan kedai kopi di Indonesia.",
  alternates: { canonical: "/about" },
};

export default function AboutPage() {
  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex h-16 max-w-4xl items-center justify-between px-4 sm:px-6">
          <Link href="/" className="flex items-center">
            <Image
              src="/logo.png"
              alt="Usaha Pintar OS"
              width={640}
              height={146}
              sizes="160px"
              className="h-8 w-auto object-contain"
              priority
            />
          </Link>
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-emerald-700"
          >
            <ArrowLeft className="h-4 w-4" />
            Beranda
          </Link>
        </div>
      </header>

      <main className="mx-auto max-w-4xl px-4 py-12 sm:px-6 space-y-8">
        <section className="rounded-2xl border border-slate-200 bg-white p-6 sm:p-10 space-y-4">
          <h1 className="text-2xl font-bold text-slate-900 sm:text-3xl">
            Tentang Usaha Pintar OS
          </h1>
          <p className="text-base leading-relaxed text-slate-600">
            Usaha Pintar OS dibuat dengan satu tujuan sederhana: membantu pemilik warung, toko
            kelontong, kedai kopi, dan usaha kecil di Indonesia tahu pasti berapa untung bersih
            usahanya setiap hari — tanpa ribet buku catatan dan tanpa istilah akuntansi yang
            membingungkan.
          </p>
          <p className="text-base leading-relaxed text-slate-600">
            Aplikasi ini dirancang ringan agar nyaman dibuka dari HP Android dengan koneksi biasa,
            sekaligus aman saat usaha berkembang ke banyak cabang dan punya tim kasir.
          </p>
          <div className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">
            <strong>Catatan Identitas Perusahaan (DUMMY / PERLU REVIEW HUKUM):</strong> Cantumkan
            nama badan hukum, alamat kantor resmi, nomor WhatsApp CS, dan email resmi sebelum
            promosi publik skala luas.
          </div>
          <div className="pt-2">
            <Link
              href="/register"
              className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-5 py-3 text-sm font-semibold text-white hover:bg-emerald-700"
            >
              Coba Gratis Sekarang
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </section>
      </main>
    </div>
  );
}
