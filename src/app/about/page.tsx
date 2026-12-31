import type { Metadata } from "next";
import Link from "next/link";
import { PublicPageShell } from "@/components/public-page-shell";

export const metadata: Metadata = {
  title: "Tentang Kami",
  description:
    "Usaha Pintar OS membantu pemilik warung, toko kelontong, kedai kopi, dan usaha kecil di Indonesia tahu untung bersihnya setiap hari.",
  alternates: { canonical: "/about" },
};

// Diisi setelah data resmi pemilik atau badan usaha tersedia.
const OWNER_IDENTITY = {
  name: "",
  address: "",
  email: "",
};

export default function AboutPage() {
  const hasIdentity = Boolean(
    OWNER_IDENTITY.name || OWNER_IDENTITY.address || OWNER_IDENTITY.email
  );

  return (
    <PublicPageShell>
      <section className="pub-card space-y-5 p-6 sm:p-10">
        <h1
          className="text-2xl font-bold tracking-[-0.02em] sm:text-3xl"
          style={{ color: "var(--pub-ink)" }}
        >
          Tentang Usaha Pintar OS
        </h1>
        <p className="max-w-[65ch] text-base leading-relaxed" style={{ color: "var(--pub-body)" }}>
          Usaha Pintar OS membantu pemilik warung, toko kelontong, kedai kopi, dan usaha kecil di
          Indonesia tahu untung bersihnya setiap hari, tanpa buku catatan dan istilah akuntansi.
        </p>
        <p className="max-w-[65ch] text-base leading-relaxed" style={{ color: "var(--pub-body)" }}>
          Aplikasi ini dirancang ringan supaya nyaman kamu buka dari HP Android dengan koneksi
          biasa, dan memisahkan data setiap usaha beserta peran tim yang kamu atur.
        </p>

        {hasIdentity && (
          <dl
            className="space-y-2 border-t pt-5 text-sm"
            style={{ borderColor: "var(--pub-divider)", color: "var(--pub-body)" }}
          >
            {OWNER_IDENTITY.name && (
              <div>
                <dt className="font-semibold" style={{ color: "var(--pub-ink)" }}>
                  Pengelola
                </dt>
                <dd>{OWNER_IDENTITY.name}</dd>
              </div>
            )}
            {OWNER_IDENTITY.address && (
              <div>
                <dt className="font-semibold" style={{ color: "var(--pub-ink)" }}>
                  Alamat
                </dt>
                <dd>{OWNER_IDENTITY.address}</dd>
              </div>
            )}
            {OWNER_IDENTITY.email && (
              <div>
                <dt className="font-semibold" style={{ color: "var(--pub-ink)" }}>
                  Email dukungan
                </dt>
                <dd>
                  <a href={`mailto:${OWNER_IDENTITY.email}`} className="pub-link font-medium">
                    {OWNER_IDENTITY.email}
                  </a>
                </dd>
              </div>
            )}
          </dl>
        )}

        <div className="pt-2">
          <Link href="/register" className="pub-btn-primary">
            Daftar gratis
          </Link>
        </div>
      </section>
    </PublicPageShell>
  );
}
