import type { Metadata } from "next";
import { PublicPageShell } from "@/components/public-page-shell";

export const metadata: Metadata = {
  title: "Kebijakan Privasi",
  description:
    "Penjelasan cara Usaha Pintar OS mengumpulkan, menyimpan, melindungi, dan menghapus data pribadi Anda.",
  alternates: { canonical: "/privacy" },
};

export default function PrivacyPage() {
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
            Kebijakan Privasi
          </h1>
          <p className="text-sm" style={{ color: "var(--pub-muted)" }}>
            Pembaruan terakhir: 31 Desember 2026
          </p>
        </header>

        <section className="space-y-2">
          <h2 className="text-base font-semibold" style={{ color: "var(--pub-ink)" }}>
            1. Data yang Kami Kumpulkan
          </h2>
          <p className="max-w-[68ch]">
            Kami mengumpulkan informasi yang Anda berikan saat mendaftar dan menggunakan Usaha
            Pintar OS: nama lengkap, alamat email, nomor telepon atau WhatsApp (opsional), foto
            profil dan logo usaha (opsional), profil usaha, produk, stok, catatan penjualan,
            pengeluaran, foto nota pengeluaran (opsional), serta data pelanggan yang Anda simpan.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="text-base font-semibold" style={{ color: "var(--pub-ink)" }}>
            2. Dasar dan Tujuan Pemrosesan
          </h2>
          <p className="max-w-[68ch]">
            Data diproses berdasarkan persetujuan Anda dan kebutuhan pelaksanaan layanan untuk
            menjalankan kasir dan pembukuan usaha, menjaga keamanan akun, memisahkan data antar
            usaha berdasarkan peran anggota, serta menampilkan laporan usaha Anda. Kami tidak
            menjual data Anda kepada pihak ketiga.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="text-base font-semibold" style={{ color: "var(--pub-ink)" }}>
            3. Penyedia, Lokasi Penyimpanan, dan Pihak Ketiga
          </h2>
          <p className="max-w-[68ch]">
            Layanan ini berjalan di atas penyedia infrastruktur berikut:
          </p>
          <ul className="list-disc space-y-1.5 pl-5 max-w-[68ch]">
            <li>
              <strong>Vercel</strong> (wilayah server aplikasi <code className="text-[13px]">sin1</code>, Singapura) untuk menayangkan aplikasi web.
            </li>
            <li>
              <strong>Supabase</strong> untuk basis data, autentikasi akun, dan penyimpanan berkas (avatar, logo, foto produk, serta foto nota di bucket privat).
            </li>
            <li>
              <strong>Google OAuth</strong> (opsional) hanya apabila Anda memilih masuk atau mendaftar menggunakan akun Google.
            </li>
            <li>
              <strong>WhatsApp</strong> hanya terbuka di perangkat Anda saat Anda sendiri mengetuk tombol kirim struk atau tombol bantuan.
            </li>
          </ul>
        </section>

        <section className="space-y-2">
          <h2 className="text-base font-semibold" style={{ color: "var(--pub-ink)" }}>
            4. Lama Penyimpanan dan Penghapusan Akun
          </h2>
          <p className="max-w-[68ch]">
            Data usaha dan akun Anda disimpan selama akun masih aktif digunakan. Apabila Anda
            mengajukan permintaan penghapusan akun melalui halaman Pengaturan, terdapat masa
            tenggang <strong>14 hari</strong> sebelum jadwal penghapusan diproses. Selama masa
            tenggang tersebut, Anda masih dapat membatalkan permintaan dari halaman Pengaturan.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="text-base font-semibold" style={{ color: "var(--pub-ink)" }}>
            5. Hak Anda
          </h2>
          <ul className="list-disc space-y-1.5 pl-5 max-w-[68ch]">
            <li>Mengakses dan memperbarui data profil di halaman Pengaturan.</li>
            <li>Mengunduh salinan data usaha Anda dalam format JSON atau CSV.</li>
            <li>Mengajukan penghapusan akun dan data pribadi melalui halaman Pengaturan atau WhatsApp resmi kami.</li>
            <li>Menarik persetujuan pemrosesan dengan menghentikan penggunaan layanan.</li>
          </ul>
        </section>

        <section className="space-y-2">
          <h2 className="text-base font-semibold" style={{ color: "var(--pub-ink)" }}>
            6. Keamanan Data
          </h2>
          <p className="max-w-[68ch]">
            Akses data dibatasi di server dan basis data mengikuti usaha aktif serta peran anggota.
            Foto nota pengeluaran disimpan pada penyimpanan privat dan diakses melalui tautan
            bertanda tangan berjangka waktu singkat.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="text-base font-semibold" style={{ color: "var(--pub-ink)" }}>
            7. Kontak
          </h2>
          <p className="max-w-[68ch]">
            Untuk pertanyaan terkait data pribadi atau permintaan penghapusan akun, hubungi kami di{" "}
            <a
              href="https://wa.me/628213904831"
              target="_blank"
              rel="noopener noreferrer"
              className="pub-link font-semibold tabular-nums"
            >
              WhatsApp +62 821-3904-831
            </a>
            .
          </p>
        </section>
      </article>
    </PublicPageShell>
  );
}
