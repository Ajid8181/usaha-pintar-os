"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { BrandLogo } from "@/components/brand-logo";
import { ThemeToggle } from "@/components/theme-toggle";

const NAV_LINKS = [
  { href: "#demo", label: "Demo" },
  { href: "#fitur", label: "Fitur" },
  { href: "#cara-kerja", label: "Cara Kerja" },
  { href: "#faq", label: "FAQ" },
];

export function LandingNav() {
  const [progress, setProgress] = useState(0);
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const updateScroll = () => {
      const doc = document.documentElement;
      const max = Math.max(1, doc.scrollHeight - doc.clientHeight);
      const y = window.scrollY;
      setScrolled(y > 16);
      setProgress(Math.min(100, Math.max(0, (y / max) * 100)));
    };
    updateScroll();
    window.addEventListener("scroll", updateScroll, { passive: true });
    window.addEventListener("resize", updateScroll, { passive: true });
    return () => {
      window.removeEventListener("scroll", updateScroll);
      window.removeEventListener("resize", updateScroll);
    };
  }, []);

  return (
    <header
      className={`sticky top-0 z-50 border-b landing-nav backdrop-blur-xl transition-shadow duration-300 ${
        scrolled ? "shadow-[0_10px_30px_-18px_rgba(4,18,13,0.45)]" : ""
      }`}
    >
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-2 px-3 sm:px-6">
        <Link href="/" className="flex shrink-0 items-center" aria-label="Beranda Usaha Pintar OS">
          <BrandLogo
            className="h-6 w-auto object-contain sm:h-8"
            sizes="(max-width: 640px) 115px, 160px"
            priority
          />
        </Link>

        <nav aria-label="Navigasi utama" className="hidden items-center gap-7 md:flex">
          {NAV_LINKS.map((item) => (
            <a
              key={item.href}
              href={item.href}
              className="landing-muted text-sm font-medium transition-colors hover:text-emerald-500"
            >
              {item.label}
            </a>
          ))}
        </nav>

        <div className="flex shrink-0 items-center gap-1.5 sm:gap-2.5">
          <div className="hidden sm:block">
            <ThemeToggle />
          </div>
          <Link
            href="/login"
            className="inline-flex h-9 shrink-0 items-center whitespace-nowrap rounded-xl px-2.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-100 sm:h-10 sm:px-3.5 sm:text-sm"
          >
            Masuk
          </Link>
          <Link
            href="/register"
            className="btn-emerald-grad inline-flex h-9 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-xl px-3 text-xs sm:h-10 sm:px-4 sm:text-sm"
          >
            <span className="sm:hidden">Daftar</span>
            <span className="hidden sm:inline">Daftar Gratis</span>
            <ArrowRight className="hidden h-3.5 w-3.5 sm:block" aria-hidden="true" />
          </Link>
        </div>
      </div>

      {/* Live reading progress hairline */}
      <div className="pointer-events-none h-[2px] w-full overflow-hidden bg-transparent">
        <div
          className="h-full bg-gradient-to-r from-emerald-500 via-emerald-400 to-amber-400 transition-[width] duration-100 ease-out"
          style={{ width: `${progress}%` }}
        />
      </div>
    </header>
  );
}
