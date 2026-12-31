"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { Menu, X } from "lucide-react";
import { trackLandingCta } from "@/lib/landing-analytics";

const NAV_LINKS = [
  { href: "#sorotan", label: "Sorotan" },
  { href: "#sehari", label: "Sehari" },
  { href: "#kalkulator", label: "Kalkulator" },
  { href: "#laporan", label: "Laporan" },
  { href: "#peran", label: "Peran" },
  { href: "#faq", label: "FAQ" },
];

const MOBILE_BAR_LINKS = [
  { href: "#sorotan", label: "Sorotan" },
  { href: "#sehari", label: "Sehari" },
  { href: "#laporan", label: "Laporan" },
];

export function LandingNav() {
  const [afterHero, setAfterHero] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);

  useEffect(() => {
    const hero = document.getElementById("hero");
    if (!hero || !("IntersectionObserver" in window)) return;

    const observer = new IntersectionObserver(
      (entries) => {
        const isPast = !entries[0]?.isIntersecting;
        setAfterHero(isPast);
        if (isPast) setMenuOpen(false);
      },
      { threshold: 0.04, rootMargin: "-64px 0px 0px 0px" }
    );
    observer.observe(hero);
    return () => observer.disconnect();
  }, []);

  return (
    <header
      data-sticky-mode={afterHero ? "product-bar" : "hero-nav"}
      className={`sticky top-0 z-50 border-b transition-[background-color,border-color] duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] ${
        afterHero
          ? "border-[#142033]/14 bg-[#F2F6F4]/95 backdrop-blur-md"
          : "border-transparent bg-[#F2F6F4]"
      }`}
    >
      {/* Hero Navigation State */}
      {!afterHero ? (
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

          <nav aria-label="Navigasi utama" className="hidden items-center gap-6 lg:flex">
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
              className="lp-cta-primary !min-h-[44px] !px-3.5 !text-[14px] whitespace-nowrap sm:!px-4"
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
              className="inline-flex h-11 w-11 items-center justify-center rounded-[8px] border border-[#142033]/14 bg-white text-[#142033] lg:hidden cursor-pointer"
            >
              {menuOpen ? (
                <X className="h-5 w-5 stroke-[1.75]" aria-hidden="true" />
              ) : (
                <Menu className="h-5 w-5 stroke-[1.75]" aria-hidden="true" />
              )}
            </button>
          </div>
        </div>
      ) : (
        /* Compact Sticky Product Bar (shown after hero exits viewport) */
        <div className="mx-auto flex h-14 max-w-6xl items-center justify-between gap-3 px-4 sm:px-6 lg:px-8">
          <a
            href="#hero"
            className="min-h-[44px] shrink-0 inline-flex items-center text-[15px] font-bold tracking-[-0.015em] text-[#142033] whitespace-nowrap"
          >
            Usaha Pintar OS
          </a>

          {/* Desktop links */}
          <nav
            aria-label="Navigasi bar produk"
            className="hidden items-center gap-6 md:flex"
          >
            {NAV_LINKS.map((item) => (
              <a
                key={item.href}
                href={item.href}
                className="inline-flex min-h-[44px] items-center text-[13px] font-medium text-[#475569] transition-colors duration-150 hover:text-[#142033]"
              >
                {item.label}
              </a>
            ))}
          </nav>

          {/* Mobile concise links (no duplicate CTA button since sticky bottom CTA is active) */}
          <nav
            aria-label="Navigasi ringkas seluler"
            className="flex items-center gap-3 md:hidden"
          >
            {MOBILE_BAR_LINKS.map((item) => (
              <a
                key={item.href}
                href={item.href}
                className="inline-flex min-h-[44px] items-center text-[13px] font-medium text-[#475569] transition-colors duration-150 hover:text-[#142033] whitespace-nowrap"
              >
                {item.label}
              </a>
            ))}
          </nav>

          {/* Desktop primary CTA */}
          <div className="hidden shrink-0 md:block">
            <Link
              href="/register"
              onClick={() => trackLandingCta("cta_register_nav", "product_bar")}
              className="lp-cta-primary !min-h-[38px] !px-4 !text-[13px] whitespace-nowrap"
            >
              Daftar gratis
            </Link>
          </div>
        </div>
      )}

      {!afterHero && menuOpen && (
        <nav
          id="mobile-nav-drawer"
          aria-label="Navigasi seluler"
          className="border-t border-[#142033]/14 bg-[#F2F6F4] px-4 py-3 lg:hidden"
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
