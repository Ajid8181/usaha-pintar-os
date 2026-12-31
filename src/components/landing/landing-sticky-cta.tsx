"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { trackLandingCta } from "@/lib/landing-analytics";

/**
 * Tombol daftar menempel di bawah layar mobile setelah hero lewat,
 * lalu otomatis tersembunyi saat ajakan penutup terlihat atau sudah dilewati (footer).
 */
export function LandingStickyCta() {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    let rafId = 0;

    const evaluate = () => {
      const hero = document.getElementById("hero");
      const closing = document.getElementById("penutup");
      if (!hero) {
        setVisible(false);
        return;
      }

      const heroRect = hero.getBoundingClientRect();
      const heroPassed = heroRect.bottom <= 48;

      let closingReachedOrPassed = false;
      if (closing) {
        const closingRect = closing.getBoundingClientRect();
        // Hide while #penutup is visible AND after scrolling past it into <footer>
        closingReachedOrPassed = closingRect.top <= window.innerHeight - 40;
      }

      setVisible(heroPassed && !closingReachedOrPassed);
    };

    const schedule = () => {
      if (rafId) return;
      rafId = window.requestAnimationFrame(() => {
        rafId = 0;
        evaluate();
      });
    };

    evaluate();
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule, { passive: true });

    // Re-evaluate once dynamically imported #penutup mounts
    const mo = new MutationObserver(() => schedule());
    mo.observe(document.body, { childList: true, subtree: true });

    return () => {
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", schedule);
      mo.disconnect();
      if (rafId) window.cancelAnimationFrame(rafId);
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
