import type { Metadata } from "next";
import Link from "next/link";
import Image from "next/image";
import { ArrowLeft } from "lucide-react";

export const metadata: Metadata = {
  title: "Syarat dan Ketentuan",
  description: "Syarat dan ketentuan penggunaan platform Usaha Pintar OS untuk UMKM Indonesia.",
  alternates: { canonical: "/terms" },
};

export default function TermsPage() {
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

      <main className="mx-auto max-w-4xl px-4 py-12 sm:px-6">
        <div className="mb-6 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900">
          <strong>DRAFT — PERLU REVIEW HUKUM:</strong> Dokumen ini adalah kerangka awal syarat
          layanan dan wajib ditinjau oleh konsultan hukum Indonesia sebelum digunakan secara resmi.
        </div>

        <article className="space-y-6 rounded-2xl border border-slate-200 bg-white p-6 sm:p-10 text-sm leading-relaxed text-slate-700">
          <header className="space-y-2 border-b border-slate-100 pb-4">
            <h1 className="text-2xl font-bold text-slate-900 sm:text-3xl">Syarat dan Ketentuan</h1>
            <p className="text-slate-500">Pembaruan terakhir: 19 Desember 2026</p>
          </header>

          <section className="space-y-2">
            <h2 className="text-base font-semibold text-slate-900">1. Penggunaan Layanan</h2>
            <p>
              Usaha Pintar OS menyediakan alat pencatatan penjualan, stok barang, pengeluaran,
              pelanggan, dan ringkasan keuangan untuk usaha UMKM. Anda bertanggung jawab menjaga
              kerahasiaan kata sandi dan hak akses tim yang Anda undang.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="text-base font-semibold text-slate-900">2. Akurasi Laporan & Pajak</h2>
            <p>
              Angka laba, biaya, maupun estimasi pajak di aplikasi dihitung dari data yang Anda
              masukkan. Informasi pajak bersifat <strong>estimasi</strong> dan bukan nasihat pajak,
              akuntansi, atau hukum resmi. Konsultasikan dengan konsultan pajak resmi untuk
              pelaporan SPT Anda.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="text-base font-semibold text-slate-900">3. Kepemilikan Data</h2>
            <p>
              Seluruh data usaha, produk, transaksi, dan pelanggan yang Anda input sepenuhnya tetap
              menjadi milik Anda. Anda dapat mengekspor data kapan saja melalui fitur ekspor di
              halaman Pengaturan dan Laporan.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="text-base font-semibold text-slate-900">4. Batasan Tanggung Jawab</h2>
            <p>
              Kami berupaya menjaga ketersediaan layanan sebaik mungkin, namun tidak bertanggung
              jawab atas kerugian tidak langsung akibat kesalahan input pengguna, gangguan koneksi
              internet perangkat, atau penyalahgunaan akses oleh staf yang Anda izinkan sendiri.
            </p>
          </section>
        </article>
      </main>
    </div>
  );
}
