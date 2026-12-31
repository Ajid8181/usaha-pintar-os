"use client";

import { useEffect, useRef, useState } from "react";
import { useMotionCapabilities } from "@/lib/landing-motion";

const SECTION_MARKERS = [
  { id: "hero", label: "Struk pertama" },
  { id: "sorotan", label: "Sorotan" },
  { id: "sehari", label: "Sehari di kedaimu" },
  { id: "kalkulator", label: "Hitung untung" },
  { id: "laporan", label: "Laporan" },
  { id: "aman", label: "Aman saat ramai" },
  { id: "peran", label: "Siapa boleh apa" },
  { id: "pelanggan", label: "Pelanggan" },
  { id: "mulai", label: "Tiga langkah" },
  { id: "faq", label: "FAQ" },
  { id: "penutup", label: "Tutup kas" },
];

export function LandingScrollTape() {
  const railFillRef = useRef<HTMLDivElement | null>(null);
  const desktopLabelRef = useRef<HTMLDivElement | null>(null);
  const [activeLabel, setActiveLabel] = useState(SECTION_MARKERS[0].label);
  const motion = useMotionCapabilities();

  useEffect(() => {
    const updateActive = () => {
      const mid = window.innerHeight * 0.4;
      let found = SECTION_MARKERS[0].label;
      for (const marker of SECTION_MARKERS) {
        const el = document.getElementById(marker.id);
        if (!el) continue;
        const rect = el.getBoundingClientRect();
        if (rect.top <= mid) {
          found = marker.label;
        }
      }
      setActiveLabel(found);
    };

    const updateProgress = () => {
      const docHeight =
        document.documentElement.scrollHeight - window.innerHeight;
      const ratio = docHeight > 0 ? Math.min(1, Math.max(0, window.scrollY / docHeight)) : 0;
      if (railFillRef.current) {
        railFillRef.current.style.transform = `scaleY(${ratio})`;
      }
      if (desktopLabelRef.current && !motion.reduced) {
        desktopLabelRef.current.style.transform = `translateY(${ratio * (window.innerHeight - 180)}px)`;
      }
      updateActive();
    };

    let rafId = 0;
    const onScroll = () => {
      if (motion.reduced) {
        updateProgress();
        return;
      }
      if (rafId) return;
      rafId = window.requestAnimationFrame(() => {
        rafId = 0;
        updateProgress();
      });
    };

    updateProgress();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll, { passive: true });
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
      if (rafId) window.cancelAnimationFrame(rafId);
    };
  }, [motion.reduced]);

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-y-0 left-0 z-30 w-1 lg:w-6"
    >
      {/* Mobile: 4px thin tape edge without narrowing content */}
      <div className="h-full w-1 bg-[#142033]/8 lg:w-1.5">
        <div
          ref={railFillRef}
          className="h-full w-full origin-top bg-[#059669]"
          style={{ transform: "scaleY(0)" }}
        />
      </div>

      {/* Desktop wide margin: vertical printed section tag traveling along paper tape */}
      <div
        ref={desktopLabelRef}
        className="hidden xl:flex fixed top-20 left-3 items-center gap-2"
        style={{ transform: "translateY(0px)" }}
      >
        <div className="border border-[#142033]/14 bg-white px-2 py-1 text-[11px] font-medium text-[#142033] shadow-xs tabular-nums whitespace-nowrap [writing-mode:vertical-rl] rotate-180">
          {activeLabel}
        </div>
      </div>
    </div>
  );
}
