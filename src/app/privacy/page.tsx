import type { Metadata } from "next";
import Link from "next/link";
import Image from "next/image";
import { ArrowLeft } from "lucide-react";

export const metadata: Metadata = {
  title: "Kebijakan Privasi",
  description:
    "Penjelasan cara Usaha Pintar OS mengumpulkan, melindungi, dan mengelola data pribadi Anda sesuai UU PDP No. 27 Tahun 2022.",
  alternates: { canonical: "/privacy" },
};

export default function PrivacyPage() {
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
          <strong>DRAFT — PERLU REVIEW HUKUM:</strong> Dokumen ini disusun sebagai kerangka awal
          kepatuhan UU No. 27 Tahun 2022 tentang Pelindungan Data Pribadi (UU PDP) dan wajib
          ditinjau konsultan hukum sebelum peluncuran komersial penuh.
        </div>

        <article className="space-y-6 rounded-2xl border border-slate-200 bg-white p-6 sm:p-10 text-sm leading-relaxed text-slate-700">
          <header className="space-y-2 border-b border-slate-100 pb-4">
            <h1 className="text-2xl font-bold text-slate-900 sm:text-3xl">Kebijakan Privasi</h1>
            <p className="text-slate-500">Pembaruan terakhir: 19 Desember 2026</p>
          </header>

          <section className="space-y-2">
            <h2 className="text-base font-semibold text-slate-900">1. Data yang Kami Kumpulkan</h2>
            <p>
              Kami mengumpulkan informasi yang Anda berikan secara langsung saat mendaftar dan
              menggunakan Usaha Pintar OS: nama lengkap, alamat email, nomor telepon/WhatsApp
              (opsional), profil usaha, produk, stok, catatan penjualan, pengeluaran, dan data
              pelanggan yang Anda simpan.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="text-base font-semibold text-slate-900">2. Dasar dan Tujuan Pemrosesan</h2>
            <p>
              Data diproses berdasarkan persetujuan Anda dan kebutuhan pelaksanaan layanan untuk:
              menjalankan kasir dan pembukuan usaha, menjaga keamanan akun, memisahkan data antar
              usaha, serta menyediakan laporan usaha Anda. Kami tidak menjual data Anda kepada pihak
              ketiga.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="text-base font-semibold text-slate-900">3. Hak Anda (UU PDP)</h2>
            <ul className="list-disc space-y-1 pl-5">
              <li>Mengakses dan memperbarui data profil di halaman Pengaturan.</li>
              <li>Mengunduh salinan data usaha Anda dalam format JSON atau CSV.</li>
              <li>Mengajukan penghapusan akun dan data pribadi melalui email dukungan.</li>
              <li>Menarik persetujuan pemrosesan dengan menghentikan penggunaan layanan.</li>
            </ul>
          </section>

          <section className="space-y-2">
            <h2 className="text-base font-semibold text-slate-900">4. Penyimpanan & Keamanan</h2>
            <p>
              Data disimpan menggunakan layanan basis data terenkripsi dengan pembatasan akses per
              usaha dan pencatatan aktivitas penting. Apabila terjadi insiden kebocoran data yang
              berdampak pada Anda, kami berkomitmen memberikan pemberitahuan sesuai ketentuan UU
              PDP (maksimal 3×24 jam setelah diketahui).
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="text-base font-semibold text-slate-900">5. Kontak Pelindungan Data</h2>
            <p>
              Untuk pertanyaan terkait data pribadi atau permintaan penghapusan akun, hubungi kami
              di <span className="font-medium text-slate-900">support@usahapintar.id (DUMMY — ganti email resmi)</span>.
            </p>
          </section>
        </article>
      </main>
    </div>
  );
}
