"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { Menu, X } from "lucide-react";
import { trackLandingCta } from "@/lib/landing-analytics";

const NAV_LINKS = [
  { href: "#sehari", label: "Sehari" },
  { href: "#kalkulator", label: "Kalkulator" },
  { href: "#laporan", label: "Laporan" },
  { href: "#peran", label: "Peran" },
  { href: "#faq", label: "FAQ" },
];

export function LandingNav() {
  const [scrolled, setScrolled] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 12);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  return (
    <header
      className={`sticky top-0 z-50 border-b transition-colors duration-150 ${
        scrolled
          ? "border-[#142033]/12 bg-[#F2F6F4]/95 backdrop-blur-sm"
          : "border-transparent bg-[#F2F6F4]"
      }`}
    >
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
        <Link
          href="/"
          className="flex min-h-[44px] shrink-0 items-center"
          aria-label="Usaha Pintar OS"
        >
          <Image
            src="/logo.png"
            alt="Usaha Pintar OS"
            width={640}
            height={146}
            sizes="148px"
            priority
            className="h-5 w-auto object-contain sm:h-7"
          />
        </Link>

        <nav aria-label="Navigasi utama" className="hidden items-center gap-7 lg:flex">
          {NAV_LINKS.map((item) => (
            <a
              key={item.href}
              href={item.href}
              className="inline-flex min-h-[44px] items-center text-[14px] font-medium text-[#475569] transition-colors duration-150 hover:text-[#142033]"
            >
              {item.label}
            </a>
          ))}
        </nav>

        <div className="flex shrink-0 items-center gap-2 sm:gap-4">
          <Link
            href="/login"
            className="inline-flex min-h-[44px] items-center px-2 text-[14px] font-medium text-[#142033] transition-opacity duration-150 hover:opacity-75 whitespace-nowrap"
          >
            Masuk
          </Link>
          <Link
            href="/register"
            onClick={() => trackLandingCta("cta_register_nav", "header")}
            className="inline-flex min-h-[44px] items-center justify-center rounded-[8px] bg-[#047857] px-3.5 text-[14px] font-semibold text-white transition-colors duration-150 hover:bg-[#065F46] active:scale-[0.98] whitespace-nowrap sm:px-4"
          >
            <span className="sm:hidden">Daftar</span>
            <span className="hidden sm:inline">Daftar gratis</span>
          </Link>
          <button
            type="button"
            aria-expanded={menuOpen}
            aria-controls="mobile-nav-drawer"
            aria-label={menuOpen ? "Tutup menu navigasi" : "Buka menu navigasi"}
            onClick={() => setMenuOpen((prev) => !prev)}
            className="inline-flex h-11 w-11 items-center justify-center rounded-[8px] border border-[#142033]/18 bg-white text-[#142033] lg:hidden cursor-pointer"
          >
            {menuOpen ? (
              <X className="h-5 w-5 stroke-[1.75]" aria-hidden="true" />
            ) : (
              <Menu className="h-5 w-5 stroke-[1.75]" aria-hidden="true" />
            )}
          </button>
        </div>
      </div>

      {menuOpen && (
        <nav
          id="mobile-nav-drawer"
          aria-label="Navigasi seluler"
          className="border-t border-[#142033]/12 bg-[#F2F6F4] px-4 py-3 lg:hidden"
        >
          <ul className="flex flex-col">
            {NAV_LINKS.map((item) => (
              <li key={item.href}>
                <a
                  href={item.href}
                  onClick={() => setMenuOpen(false)}
                  className="flex min-h-[44px] items-center border-b border-[#142033]/10 text-[15px] font-medium text-[#142033] last:border-b-0"
                >
                  {item.label}
                </a>
              </li>
            ))}
          </ul>
        </nav>
      )}
    </header>
  );
}
