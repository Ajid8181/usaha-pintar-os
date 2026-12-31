"use client";

import { useRef, useState } from "react";
import Image from "next/image";
import { useGSAP } from "@gsap/react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { MOTION_EASE, useMotionCapabilities } from "@/lib/landing-motion";

gsap.registerPlugin(ScrollTrigger, useGSAP);

interface DayStep {
  time: string;
  title: string;
  desc: string;
  footnote?: string;
  routeLabel: string;
  imageSrc: string;
  imageWidth: number;
  imageHeight: number;
  imageAlt: string;
  isNight?: boolean;
}

const DAY_STEPS: DayStep[] = [
  {
    time: "07.00",
    title: "Buka shift",
    desc: "Catat modal awal di laci kasir sebelum pelanggan pertama datang supaya uang kembalian dan omzet tunai tercatat rapi.",
    footnote: "Data buka dan tutup shift saat ini tersimpan di browser perangkat yang kamu pakai.",
    routeLabel: "/shifts",
    imageSrc: "/images/app/shifts.jpg",
    imageWidth: 1601,
    imageHeight: 895,
    imageAlt: "Tampilan halaman Shift Kasir dan Tutup Kas Usaha Pintar OS untuk mencatat modal awal laci",
  },
  {
    time: "10.30",
    title: "Catat penjualan",
    desc: "Terima Tunai, QRIS, Transfer, atau Debit dengan nominal cepat dan kembalian otomatis. Cetak struk 58mm atau 80mm, atau kirim ke WhatsApp pelanggan.",
    routeLabel: "/pos",
    imageSrc: "/images/app/pos.jpg",
    imageWidth: 1596,
    imageHeight: 998,
    imageAlt: "Tampilan halaman Kasir Usaha Pintar OS dengan pencarian, scan barcode, pilihan produk, dan keranjang belanja",
  },
  {
    time: "15.00",
    title: "Produk dan stok",
    desc: "Pantau harga modal, harga jual, margin, dan jumlah stok setiap produk dalam satu tabel. Kamu juga bisa mengatur resep bahan supaya stok terpotong otomatis saat terjual.",
    routeLabel: "/products",
    imageSrc: "/images/app/products.jpg",
    imageWidth: 1598,
    imageHeight: 996,
    imageAlt: "Tampilan halaman Daftar Produk Usaha Pintar OS dengan harga modal, harga jual, margin, dan stok",
  },
  {
    time: "22.00",
    title: "Tutup kas malam",
    desc: "Hitung uang fisik di laci, cocokkan dengan total penjualan tunai hari ini, lalu simpan rekap sebelum pulang.",
    routeLabel: "/shifts",
    imageSrc: "/images/app/shifts.jpg",
    imageWidth: 1601,
    imageHeight: 895,
    imageAlt: "Tampilan halaman Shift Kasir dan Tutup Kas Usaha Pintar OS untuk memantau penjualan tunai dan rekap tutup kas",
    isNight: true,
  },
];

export function LandingDayStory() {
  const sectionRef = useRef<HTMLElement | null>(null);
  const bgLayerRef = useRef<HTMLDivElement | null>(null);
  const [activeIdx, setActiveIdx] = useState(0);
  const motion = useMotionCapabilities();

  useGSAP(
    () => {
      if (!sectionRef.current || !motion.allowPin) return;

      ScrollTrigger.create({
        trigger: sectionRef.current,
        start: "top top",
        end: "+=200%", // Total pinned scroll = 3 screens (1 visible + 2 scroll distance)
        pin: true,
        scrub: 0.25,
        anticipatePin: 1,
        onUpdate: (self) => {
          const idx = Math.min(3, Math.floor(self.progress * 3.99));
          setActiveIdx((prev) => (prev === idx ? prev : idx));
        },
      });
    },
    { scope: sectionRef, dependencies: [motion.allowPin], revertOnUpdate: true }
  );

  // Mobile/lite: once reveal on individual cards without pinning
  useGSAP(
    () => {
      if (motion.allowPin || motion.reduced || !sectionRef.current) return;
      const cards = gsap.utils.toArray<HTMLElement>("[data-day-card]");
      cards.forEach((card) => {
        gsap.fromTo(
          card,
          { y: 14, opacity: 0.85 },
          {
            y: 0,
            opacity: 1,
            duration: 0.45,
            ease: MOTION_EASE,
            scrollTrigger: {
              trigger: card,
              start: "top 88%",
              once: true,
            },
          }
        );
      });
    },
    {
      scope: sectionRef,
      dependencies: [motion.allowPin, motion.reduced],
      revertOnUpdate: true,
    }
  );

  const activeStep = DAY_STEPS[activeIdx];
  const isNightView = activeIdx === 3;

  return (
    <section
      id="sehari"
      ref={sectionRef}
      className="lp-anchor relative border-y border-[#142033]/12 bg-[#F2F6F4] overflow-x-clip"
    >
      {/* Desktop night overlay fades cleanly together with text swap so contrast stays high */}
      {motion.allowPin && (
        <div
          ref={bgLayerRef}
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-[#142033] transition-opacity duration-200 ease-out"
          style={{ opacity: isNightView ? 1 : 0 }}
        />
      )}

      {/* Desktop pinned view (>= 1024px & motion allowed) */}
      {motion.allowPin ? (
        <div
          className={`relative z-10 mx-auto flex min-h-screen max-w-6xl flex-col justify-center px-6 py-20 lg:px-8 ${
            isNightView ? "lp-night-surface text-white" : "text-[#142033]"
          }`}
        >
          <div className="mb-12 flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
            <div className="max-w-2xl space-y-3">
              <h2 className="lp-section-title">
                Sehari di kedaimu, dari buka toko sampai tutup kas
              </h2>
              <p
                className={`text-[16px] leading-relaxed ${
                  isNightView ? "text-[#CBD5E1]" : "text-[#475569]"
                }`}
              >
                Satu urutan kerja harian yang dicatat di HP, mulai dari modal awal laci sampai cek selisih uang malam hari.
              </p>
            </div>
            <p
              className={`text-[44px] font-bold leading-none tracking-tight tabular-nums ${
                isNightView ? "text-[#34D399]" : "text-[#047857]"
              }`}
            >
              {activeStep.time}
            </p>
          </div>

          <div className="grid gap-10 lg:grid-cols-12 lg:items-center">
            <div className="space-y-2 lg:col-span-5">
              {DAY_STEPS.map((step, idx) => {
                const active = idx === activeIdx;
                return (
                  <button
                    key={step.time}
                    type="button"
                    onClick={() => setActiveIdx(idx)}
                    className={`flex w-full items-start gap-4 border-b py-4 text-left transition-colors cursor-pointer ${
                      isNightView
                        ? active
                          ? "border-[#34D399]"
                          : "border-white/14 opacity-70 hover:opacity-100"
                        : active
                          ? "border-[#047857]"
                          : "border-[#142033]/12 opacity-70 hover:opacity-100"
                    }`}
                  >
                    <span
                      className={`mt-0.5 text-[13px] font-semibold tabular-nums ${
                        isNightView
                          ? active
                            ? "text-[#34D399]"
                            : "text-[#CBD5E1]"
                          : active
                            ? "text-[#047857]"
                            : "text-[#475569]"
                      }`}
                    >
                      {step.time}
                    </span>
                    <div className="space-y-1">
                      <h3 className="text-[18px] font-semibold leading-snug">
                        {step.title}
                      </h3>
                      <p
                        className={`text-[14px] leading-relaxed ${
                          isNightView ? "text-[#CBD5E1]" : "text-[#475569]"
                        }`}
                      >
                        {step.desc}
                      </p>
                      {step.footnote && (
                        <p
                          className={`text-[12px] ${
                            isNightView ? "text-[#CBD5E1]" : "text-[#475569]"
                          }`}
                        >
                          {step.footnote}
                        </p>
                      )}
                    </div>
                  </button>
                );
              })}
            </div>

            <div className="lg:col-span-7">
              <div className="lp-receipt-paper rounded-[8px] border border-[#142033]/14 p-4 sm:p-5">
                <div className="mb-3 flex flex-wrap items-center justify-between gap-2 border-b border-dashed border-[#142033]/20 pb-3 text-[13px]">
                  <span className="font-semibold text-[#142033]">
                    {activeStep.time} · {activeStep.title}
                  </span>
                  <span className="text-[12px] text-[#475569] tabular-nums">
                    Tangkapan layar asli · {activeStep.routeLabel}
                  </span>
                </div>
                <div className="overflow-hidden rounded-[6px] border border-[#142033]/12 bg-[#04120D]">
                  <Image
                    key={`${activeStep.time}-${activeStep.imageSrc}`}
                    src={activeStep.imageSrc}
                    alt={activeStep.imageAlt}
                    width={activeStep.imageWidth}
                    height={activeStep.imageHeight}
                    sizes="(max-width: 1024px) 100vw, 660px"
                    className="block h-auto w-full object-contain"
                  />
                </div>
              </div>
            </div>
          </div>
        </div>
      ) : (
        /* Mobile, reduced-motion, or lite fallback: unpinned vertical story with night card at 22.00 */
        <div className="mx-auto max-w-6xl px-4 py-16 sm:px-6 sm:py-20 lg:px-8">
          <div className="mb-10 max-w-2xl space-y-3">
            <h2 className="lp-section-title text-[#142033]">
              Sehari di kedaimu, dari buka toko sampai tutup kas
            </h2>
            <p className="text-[16px] leading-relaxed text-[#475569]">
              Satu urutan kerja harian yang dicatat di HP, mulai dari modal awal laci sampai cek selisih uang malam hari.
            </p>
          </div>

          <div className="space-y-6">
            {DAY_STEPS.map((step) => (
              <article
                key={step.time}
                data-day-card
                className={`rounded-[10px] border p-5 sm:p-7 ${
                  step.isNight
                    ? "lp-night-surface border-[#142033] bg-[#142033] text-white"
                    : "border-[#142033]/14 bg-white text-[#142033]"
                }`}
              >
                <div className="grid gap-5 md:grid-cols-12 md:items-center">
                  <div className="space-y-2 md:col-span-6">
                    <p
                      className={`text-[22px] font-bold tabular-nums ${
                        step.isNight ? "text-[#34D399]" : "text-[#047857]"
                      }`}
                    >
                      {step.time}
                    </p>
                    <h3 className="text-[20px] font-semibold">{step.title}</h3>
                    <p
                      className={`text-[15px] leading-relaxed ${
                        step.isNight ? "text-[#CBD5E1]" : "text-[#475569]"
                      }`}
                    >
                      {step.desc}
                    </p>
                    {step.footnote && (
                      <p
                        className={`text-[12px] ${
                          step.isNight ? "text-[#CBD5E1]" : "text-[#475569]"
                        }`}
                      >
                        {step.footnote}
                      </p>
                    )}
                  </div>

                  <div className="md:col-span-6">
                    <div className="overflow-hidden rounded-[6px] border border-[#142033]/16 bg-[#04120D]">
                      <Image
                        src={step.imageSrc}
                        alt={step.imageAlt}
                        width={step.imageWidth}
                        height={step.imageHeight}
                        sizes="(max-width: 768px) 100vw, 520px"
                        className="block h-auto w-full object-contain"
                      />
                    </div>
                  </div>
                </div>
              </article>
            ))}
          </div>
        </div>
      )}
    </section>
  );
}
