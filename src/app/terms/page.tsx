import type { Metadata } from "next";
import { PublicPageShell } from "@/components/public-page-shell";

export const metadata: Metadata = {
  title: "Syarat dan Ketentuan",
  description: "Syarat dan ketentuan penggunaan platform Usaha Pintar OS untuk UMKM Indonesia.",
  alternates: { canonical: "/terms" },
};

export default function TermsPage() {
  return (
    <PublicPageShell>
      <article
        className="pub-card space-y-6 p-6 text-[15px] leading-relaxed sm:p-10"
        style={{ color: "var(--pub-body)" }}
      >
        <header className="space-y-2 border-b pb-5" style={{ borderColor: "var(--pub-divider)" }}>
          <h1
            className="text-2xl font-bold tracking-[-0.02em] sm:text-3xl"
            style={{ color: "var(--pub-ink)" }}
          >
            Syarat dan Ketentuan
          </h1>
          <p className="text-sm" style={{ color: "var(--pub-muted)" }}>
            Pembaruan terakhir: 31 Desember 2026
          </p>
        </header>

        <section className="space-y-2">
          <h2 className="text-base font-semibold" style={{ color: "var(--pub-ink)" }}>
            1. Penggunaan Layanan
          </h2>
          <p className="max-w-[68ch]">
            Usaha Pintar OS menyediakan alat pencatatan penjualan, stok barang, pengeluaran,
            pelanggan, dan ringkasan keuangan untuk usaha UMKM. Anda bertanggung jawab menjaga
            kerahasiaan kata sandi dan hak akses tim yang Anda undang.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="text-base font-semibold" style={{ color: "var(--pub-ink)" }}>
            2. Biaya Layanan
          </h2>
          <p className="max-w-[68ch]">
            Untuk saat ini, fitur kasir, stok, laporan, dan pengaturan tim Usaha Pintar OS dapat
            digunakan gratis tanpa kartu kredit. Apabila ada perubahan ketentuan biaya di masa
            mendatang, kami akan menginformasikannya terlebih dahulu melalui aplikasi atau halaman
            ini.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="text-base font-semibold" style={{ color: "var(--pub-ink)" }}>
            3. Akurasi Laporan dan Pajak
          </h2>
          <p className="max-w-[68ch]">
            Angka laba, biaya, maupun estimasi pajak di aplikasi dihitung dari data yang Anda
            masukkan. Informasi pajak bersifat perkiraan dan bukan nasihat pajak, akuntansi, atau
            hukum resmi. Konsultasikan dengan konsultan pajak untuk pelaporan SPT Anda.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="text-base font-semibold" style={{ color: "var(--pub-ink)" }}>
            4. Kepemilikan Data
          </h2>
          <p className="max-w-[68ch]">
            Seluruh data usaha, produk, transaksi, dan pelanggan yang Anda input sepenuhnya tetap
            menjadi milik Anda. Anda dapat mengekspor data melalui fitur ekspor di halaman
            Pengaturan dan Laporan.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="text-base font-semibold" style={{ color: "var(--pub-ink)" }}>
            5. Penghentian Akun
          </h2>
          <p className="max-w-[68ch]">
            Anda dapat berhenti menggunakan layanan kapan saja dan mengajukan penghapusan akun
            melalui halaman Pengaturan dengan masa tenggang <strong>14 hari</strong> sebelum jadwal
            penghapusan diproses. Kami juga dapat membatasi akses apabila ditemukan penyalahgunaan
            yang melanggar hukum atau membahayakan pengguna lain.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="text-base font-semibold" style={{ color: "var(--pub-ink)" }}>
            6. Batasan Tanggung Jawab
          </h2>
          <p className="max-w-[68ch]">
            Kami berupaya menjaga ketersediaan layanan sebaik mungkin, namun tidak bertanggung
            jawab atas kerugian tidak langsung akibat kesalahan input pengguna, gangguan koneksi
            internet perangkat, atau penyalahgunaan akses oleh staf yang Anda izinkan sendiri.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="text-base font-semibold" style={{ color: "var(--pub-ink)" }}>
            7. Perubahan Syarat
          </h2>
          <p className="max-w-[68ch]">
            Kami dapat memperbarui Syarat dan Ketentuan ini sewaktu-waktu seiring pengembangan
            fitur. Tanggal pembaruan terakhir selalu tercantum di bagian atas dokumen ini.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="text-base font-semibold" style={{ color: "var(--pub-ink)" }}>
            8. Hukum yang Berlaku
          </h2>
          <p className="max-w-[68ch]">
            Syarat dan Ketentuan ini diatur dan ditafsirkan berdasarkan hukum Negara Republik
            Indonesia.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="text-base font-semibold" style={{ color: "var(--pub-ink)" }}>
            9. Kontak
          </h2>
          <p className="max-w-[68ch]">
            Jika Anda memiliki pertanyaan tentang ketentuan ini, hubungi kami di{" "}
            <a
              href="https://wa.me/628213904831"
              target="_blank"
              rel="noopener noreferrer"
              className="pub-link font-semibold tabular-nums"
            >
              WhatsApp +62 821-3904-831
            </a>{" "}
            atau{" "}
            <a
              href="https://www.instagram.com/usahapintaros"
              target="_blank"
              rel="noopener noreferrer"
              className="pub-link font-semibold"
            >
              Instagram @usahapintaros
            </a>
            .
          </p>
        </section>
      </article>
    </PublicPageShell>
  );
}
