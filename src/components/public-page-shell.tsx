import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { BrandLogo } from "@/components/brand-logo";
import { LandingCurrentYear } from "@/components/landing/landing-current-year";
import { ThemeToggle } from "@/components/theme-toggle";

interface PublicPageShellProps {
  children: React.ReactNode;
}

export function PublicPageShell({ children }: PublicPageShellProps) {
  return (
    <div className="public-page-shell flex min-h-screen flex-col">
      <header
        className="sticky top-0 z-40 border-b backdrop-blur-sm"
        style={{
          borderColor: "var(--pub-border)",
          backgroundColor: "color-mix(in srgb, var(--pub-bg) 92%, transparent)",
        }}
      >
        <div className="mx-auto flex h-16 max-w-4xl items-center justify-between gap-4 px-4 sm:px-6">
          <Link
            href="/"
            className="flex min-h-[44px] shrink-0 items-center"
            aria-label="Beranda Usaha Pintar OS"
          >
            <BrandLogo className="h-7 w-auto object-contain sm:h-8" sizes="160px" priority />
          </Link>

          <div className="flex items-center gap-3 sm:gap-4">
            <ThemeToggle />
            <Link
              href="/"
              className="inline-flex min-h-[44px] items-center gap-1.5 text-sm font-medium whitespace-nowrap transition-opacity hover:opacity-80"
              style={{ color: "var(--pub-muted)" }}
            >
              <ArrowLeft className="h-4 w-4 stroke-[1.75]" aria-hidden="true" />
              Beranda
            </Link>
          </div>
        </div>
      </header>

      <main className="mx-auto w-full max-w-4xl flex-1 px-4 py-10 sm:px-6 sm:py-14">
        {children}
      </main>

      <footer
        className="border-t"
        style={{ borderColor: "var(--pub-border)", backgroundColor: "var(--pub-bg)" }}
      >
        <div className="mx-auto grid max-w-4xl gap-8 px-4 py-10 sm:grid-cols-3 sm:px-6">
          <div className="space-y-2.5">
            <Link href="/" className="inline-flex items-center" aria-label="Beranda Usaha Pintar OS">
              <BrandLogo className="h-6 w-auto object-contain" sizes="140px" />
            </Link>
            <p className="text-[13px] leading-relaxed" style={{ color: "var(--pub-muted)" }}>
              Aplikasi kasir UMKM untuk warung, toko retail, dan kedai kopi di Indonesia.
            </p>
          </div>

          <div className="space-y-2 text-[14px]">
            <p className="font-semibold" style={{ color: "var(--pub-ink)" }}>
              Halaman
            </p>
            <ul className="space-y-1" style={{ color: "var(--pub-muted)" }}>
              <li>
                <Link href="/" className="inline-flex min-h-[36px] items-center hover:underline">
                  Beranda
                </Link>
              </li>
              <li>
                <Link href="/about" className="inline-flex min-h-[36px] items-center hover:underline">
                  Tentang
                </Link>
              </li>
              <li>
                <Link href="/privacy" className="inline-flex min-h-[36px] items-center hover:underline">
                  Kebijakan privasi
                </Link>
              </li>
              <li>
                <Link href="/terms" className="inline-flex min-h-[36px] items-center hover:underline">
                  Syarat dan ketentuan
                </Link>
              </li>
            </ul>
          </div>

          <div className="space-y-2 text-[14px]">
            <p className="font-semibold" style={{ color: "var(--pub-ink)" }}>
              Bantuan
            </p>
            <ul className="space-y-1">
              <li>
                <a
                  href="https://wa.me/628213904831"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="pub-link inline-flex min-h-[36px] items-center font-semibold tabular-nums"
                >
                  WhatsApp +62 821-3904-831
                </a>
              </li>
              <li>
                <a
                  href="https://www.instagram.com/usahapintaros"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="pub-link inline-flex min-h-[36px] items-center font-semibold"
                >
                  Instagram @usahapintaros
                </a>
              </li>
            </ul>
          </div>
        </div>

        <div
          className="border-t px-4 py-4 text-center text-[12px]"
          style={{ borderColor: "var(--pub-divider)", color: "var(--pub-muted)" }}
        >
          © <LandingCurrentYear buildYear={new Date().getFullYear()} /> Usaha Pintar OS
        </div>
      </footer>
    </div>
  );
}
