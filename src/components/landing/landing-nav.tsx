"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { BrandLogo } from "@/components/brand-logo";
import { ThemeToggle } from "@/components/theme-toggle";

const NAV_LINKS = [
  { href: "#demo", label: "Demo" },
  { href: "#fitur", label: "Fitur" },
  { href: "#cara-kerja", label: "Cara kerja" },
  { href: "#faq", label: "FAQ" },
];

export function LandingNav() {
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 12);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  return (
    <header
      className={`sticky top-0 z-50 lp-nav backdrop-blur-md transition-colors duration-150 ${
        scrolled ? "border-b lp-border" : "border-b border-transparent"
      }`}
    >
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-6">
        <Link href="/" className="flex shrink-0 items-center" aria-label="Usaha Pintar OS">
          <BrandLogo
            className="h-6 w-auto object-contain sm:h-7"
            sizes="(max-width: 640px) 115px, 150px"
            priority
          />
        </Link>

        <nav aria-label="Navigasi utama" className="hidden items-center gap-8 md:flex">
          {NAV_LINKS.map((item) => (
            <a
              key={item.href}
              href={item.href}
              className="lp-ink-2 text-[14px] font-normal transition-colors duration-150 hover:opacity-75"
            >
              {item.label}
            </a>
          ))}
        </nav>

        <div className="flex shrink-0 items-center gap-4">
          <div className="hidden sm:block">
            <ThemeToggle />
          </div>
          <Link
            href="/login"
            className="lp-ink-2 whitespace-nowrap text-[14px] font-normal transition-colors duration-150 hover:opacity-75"
          >
            Masuk
          </Link>
          <Link
            href="/register"
            className="lp-btn-primary inline-flex h-9 shrink-0 items-center whitespace-nowrap px-4 text-[14px]"
          >
            <span className="sm:hidden">Daftar</span>
            <span className="hidden sm:inline">Daftar gratis</span>
          </Link>
        </div>
      </div>
    </header>
  );
}
