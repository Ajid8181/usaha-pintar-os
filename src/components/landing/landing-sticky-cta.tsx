"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { trackLandingCta } from "@/lib/landing-analytics";

/**
 * Tombol daftar menempel di bawah layar mobile setelah hero lewat,
 * lalu otomatis tersembunyi saat ajakan penutup terlihat.
 */
export function LandingStickyCta() {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const hero = document.getElementById("hero");
    const closing = document.getElementById("penutup");
    if (!hero || !closing || !("IntersectionObserver" in window)) return;

    let heroGone = false;
    let closingSeen = false;

    const update = () => setVisible(heroGone && !closingSeen);

    const heroObserver = new IntersectionObserver(
      (entries) => {
        heroGone = !entries[0]?.isIntersecting;
        update();
      },
      { threshold: 0.05 }
    );

    const closingObserver = new IntersectionObserver(
      (entries) => {
        closingSeen = Boolean(entries[0]?.isIntersecting);
        update();
      },
      { threshold: 0.08 }
    );

    heroObserver.observe(hero);
    closingObserver.observe(closing);

    return () => {
      heroObserver.disconnect();
      closingObserver.disconnect();
    };
  }, []);

  if (!visible) return null;

  return (
    <div
      className="fixed inset-x-0 bottom-0 z-40 border-t border-[#142033]/14 bg-[#F2F6F4]/95 px-4 pt-3 pb-[max(12px,env(safe-area-inset-bottom))] backdrop-blur-sm md:hidden"
    >
      <Link
        href="/register"
        onClick={() => trackLandingCta("cta_register_sticky_mobile", "sticky_mobile")}
        className="lp-cta-primary w-full"
      >
        Daftar gratis
      </Link>
    </div>
  );
}
