"use client";

import { useRef } from "react";
import Link from "next/link";
import { useGSAP } from "@gsap/react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { trackLandingCta } from "@/lib/landing-analytics";
import { MOTION_EASE, useMotionCapabilities } from "@/lib/landing-motion";

gsap.registerPlugin(ScrollTrigger, useGSAP);

export function LandingClosingReceipt() {
  const sectionRef = useRef<HTMLElement | null>(null);
  const stubRef = useRef<HTMLDivElement | null>(null);
  const motion = useMotionCapabilities();

  useGSAP(
    () => {
      if (motion.reduced || !sectionRef.current || !stubRef.current) return;
      const isMobile = window.innerWidth < 768;
      gsap.fromTo(
        stubRef.current,
        { y: 0, rotate: 0 },
        {
          y: isMobile ? 8 : 14,
          rotate: isMobile ? 0 : -0.6,
          duration: 0.7,
          ease: MOTION_EASE,
          scrollTrigger: {
            trigger: sectionRef.current,
            start: "top 78%",
            once: true,
          },
        }
      );
    },
    { scope: sectionRef, dependencies: [motion.reduced], revertOnUpdate: true }
  );

  return (
    <section
      id="penutup"
      ref={sectionRef}
      className="lp-anchor lp-section-space bg-[#142033] px-4 sm:px-6"
    >
      <div className="mx-auto max-w-xl">
        {/* Top half of receipt */}
        <div className="lp-receipt-paper lp-tear-bottom rounded-t-[4px] px-6 pt-10 pb-8 text-center sm:px-10">
          <p className="lp-receipt-mono text-[12px] text-[#475569]">
            Tutup kas harian
          </p>
          <h2 className="mt-3 text-[28px] font-bold leading-[1.1] tracking-[-0.025em] text-[#142033] sm:text-[36px]">
            Tutup kas hari ini dengan angka yang jelas
          </h2>
          <p className="mx-auto mt-3 max-w-md text-[15px] leading-relaxed text-[#475569]">
            Daftar gratis, masukkan produk pertama, dan mulai pantau untung bersih dari HP tanpa kartu kredit.
          </p>
        </div>

        {/* Torn-off stub holding the main CTA */}
        <div
          ref={stubRef}
          className="lp-receipt-paper lp-tear-top mt-8 rounded-b-[4px] px-6 pt-8 pb-8 text-center sm:px-10"
        >
          <div className="flex flex-col items-center justify-center gap-3 sm:flex-row">
            <Link
              href="/register"
              onClick={() => trackLandingCta("cta_register_closing", "closing_receipt")}
              className="lp-cta-primary w-full sm:w-auto"
            >
              Daftar gratis
            </Link>
            <Link
              href="/login"
              className="lp-cta-secondary w-full sm:w-auto"
            >
              Masuk
            </Link>
          </div>
          <p className="mt-4 text-[12px] text-[#475569] text-balance">
            Gratis untuk mulai. Tanpa kartu kredit.
          </p>
        </div>
      </div>
    </section>
  );
}
