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
  shortLabel: string;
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
    time: "10.30",
    title: "Kasir saat ramai",
    shortLabel: "Kasir",
    desc: "Terima tunai, QRIS, transfer, atau debit dengan nominal cepat dan kembalian otomatis. Cetak struk 58mm atau 80mm, atau kirim ke WhatsApp pelanggan.",
    routeLabel: "/pos",
    imageSrc: "/images/app/pos.jpg",
    imageWidth: 1596,
    imageHeight: 998,
    imageAlt: "Layar Kasir Usaha Pintar OS dengan pencarian, scan barcode, pilihan produk, dan keranjang belanja",
  },
  {
    time: "15.00",
    title: "Stok dan produk",
    shortLabel: "Stok",
    desc: "Pantau modal, harga jual, margin, dan jumlah stok setiap produk dalam satu tabel. Kamu juga bisa mengatur resep bahan supaya stok terpotong otomatis saat terjual.",
    routeLabel: "/products",
    imageSrc: "/images/app/products.jpg",
    imageWidth: 1598,
    imageHeight: 996,
    imageAlt: "Layar Daftar Produk Usaha Pintar OS dengan harga modal, harga jual, margin, dan stok",
  },
  {
    time: "22.00",
    title: "Tutup kas malam",
    shortLabel: "Tutup kas",
    desc: "Catat modal awal laci sejak buka shift pagi (07.00), lalu hitung uang fisik saat tutup toko untuk melihat selisih tunai sebelum pulang.",
    footnote: "Penting: riwayat buka dan tutup shift saat ini tersimpan di browser perangkat ini saja, belum disinkronkan ke cloud.",
    routeLabel: "/shifts",
    imageSrc: "/images/app/shifts.jpg",
    imageWidth: 1601,
    imageHeight: 895,
    imageAlt: "Layar Shift Kasir dan Tutup Kas Usaha Pintar OS untuk mencatat modal awal laci dan rekap malam",
    isNight: true,
  },
  {
    time: "22.15",
    title: "Laporan harian",
    shortLabel: "Laporan",
    desc: "Periksa ringkasan penjualan bersih, modal barang terjual, beban operasional, dan untung bersih hari ini lalu unduh CSV atau cetak PDF lewat browser.",
    routeLabel: "/reports",
    imageSrc: "/images/app/reports.jpg",
    imageWidth: 1597,
    imageHeight: 997,
    imageAlt: "Layar Laporan Keuangan Usaha Pintar OS dengan ringkasan untung bersih dan tombol ekspor",
    isNight: true,
  },
];

/**
 * Bingkai HP Android polos (tanpa logo merek pihak ketiga).
 * Menggunakan rasio lanskap supaya tangkapan layar aplikasi 16:10 tampil utuh dan tajam.
 */
function AndroidFrame({
  activeStep,
  allSteps,
  isNight,
  isAnimated = false,
}: {
  activeStep: DayStep;
  allSteps?: DayStep[];
  isNight: boolean;
  isAnimated?: boolean;
}) {
  return (
    <div
      className={`relative mx-auto w-full ${
        allSteps ? "max-w-[540px]" : "max-w-[660px]"
      } rounded-[26px] border p-2.5 transition-colors duration-700 ${
        isNight
          ? "border-white/22 bg-[#0B1220] shadow-[0_28px_64px_-28px_rgba(0,0,0,0.75)]"
          : "border-[#142033]/24 bg-[#142033] shadow-[0_28px_60px_-28px_rgba(20,32,51,0.38)]"
      }`}
    >
      {/* Subtle side camera pinhole (landscape Android edge) */}
      <span
        aria-hidden="true"
        className="pointer-events-none absolute top-1/2 left-1.5 h-2 w-2 -translate-y-1/2 rounded-full bg-white/15"
      />
      <div className="relative aspect-[16/10] w-full overflow-hidden rounded-[18px] bg-[#04120D]">
        {allSteps ? (
          allSteps.map((step) => {
            const visible = step.routeLabel === activeStep.routeLabel;
            return (
              <div
                key={step.routeLabel}
                aria-hidden={!visible}
                className={`absolute inset-0 flex items-center justify-center ${
                  isAnimated
                    ? "transition-[opacity,transform] duration-[650ms] ease-[cubic-bezier(0.22,1,0.36,1)]"
                    : ""
                }`}
                style={{
                  opacity: visible ? 1 : 0,
                  transform: visible ? "scale(1)" : "scale(0.985)",
                  pointerEvents: visible ? "auto" : "none",
                }}
              >
                <Image
                  src={step.imageSrc}
                  alt={step.imageAlt}
                  width={step.imageWidth}
                  height={step.imageHeight}
                  loading="lazy"
                  sizes="(max-width: 1024px) 100vw, 660px"
                  className="block h-full w-full object-contain"
                />
              </div>
            );
          })
        ) : (
          <Image
            src={activeStep.imageSrc}
            alt={activeStep.imageAlt}
            width={activeStep.imageWidth}
            height={activeStep.imageHeight}
            loading="lazy"
            sizes="(max-width: 768px) 100vw, 560px"
            className="block h-full w-full object-contain"
          />
        )}
      </div>
      {/* Subtle home gesture indicator */}
      <span
        aria-hidden="true"
        className="mx-auto mt-2 block h-1 w-20 rounded-full bg-white/20"
      />
    </div>
  );
}

export function LandingDayStory() {
  const sectionRef = useRef<HTMLElement | null>(null);
  const [activeIdx, setActiveIdx] = useState(0);
  const motion = useMotionCapabilities();

  useGSAP(
    () => {
      if (!sectionRef.current || !motion.allowPin) return;

      ScrollTrigger.create({
        trigger: sectionRef.current,
        start: "top top",
        end: "+=200%", // Total pinned scroll = 3 screens
        pin: true,
        scrub: 0.3,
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
          { y: 16, opacity: 0.9 },
          {
            y: 0,
            opacity: 1,
            duration: 0.65,
            ease: MOTION_EASE,
            clearProps: "transform",
            scrollTrigger: {
              trigger: card,
              start: "top 86%",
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
  const isNightView = Boolean(activeStep.isNight);

  return (
    <section
      id="sehari"
      ref={sectionRef}
      className="lp-anchor relative overflow-x-clip border-y border-[#142033]/14 bg-[#F2F6F4]"
    >
      {/* Desktop night overlay transitions cleanly together with text swap */}
      {motion.allowPin && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-[#142033] transition-opacity duration-700 ease-[cubic-bezier(0.22,1,0.36,1)]"
          style={{ opacity: isNightView ? 1 : 0 }}
        />
      )}

      {/* Desktop pinned view (>= 1024px & motion allowed): centered Android frame */}
      {motion.allowPin ? (
        <div
          className={`relative z-10 mx-auto flex h-screen max-h-[920px] min-h-[680px] max-w-6xl flex-col justify-center px-6 pt-16 pb-6 lg:px-8 ${
            isNightView ? "lp-night-surface text-white" : "text-[#142033]"
          }`}
        >
          <div className="mx-auto max-w-4xl text-center space-y-2">
            <h2 className="text-balance text-[clamp(1.85rem,3.4vw,2.75rem)] font-bold leading-[1.08] tracking-[-0.025em]">
              Sehari di kedaimu, dari buka toko sampai tutup kas
            </h2>
            <p
              className={`mx-auto max-w-[58ch] text-[17px] leading-[1.5] ${
                isNightView ? "text-[#CBD5E1]" : "text-[#475569]"
              }`}
            >
              Satu layar Android menampilkan kasir, stok, tutup kas malam, dan laporan harian.
            </p>
          </div>

          {/* Centered plain Android device frame */}
          <div className="mt-6">
            <AndroidFrame
              activeStep={activeStep}
              allSteps={DAY_STEPS}
              isNight={isNightView}
              isAnimated={!motion.reduced}
            />
          </div>

          {/* Active step caption + 4-step switcher */}
          <div className="mx-auto mt-5 w-full max-w-3xl text-center">
            <div className="min-h-[72px] space-y-1">
              <p
                className={`text-[15px] font-semibold tabular-nums ${
                  isNightView ? "text-[#34D399]" : "text-[#047857]"
                }`}
              >
                {activeStep.time} · {activeStep.title}
              </p>
              <p
                className={`mx-auto max-w-[60ch] text-[15px] leading-relaxed ${
                  isNightView ? "text-[#CBD5E1]" : "text-[#475569]"
                }`}
              >
                {activeStep.desc}
              </p>
              {activeStep.footnote && (
                <p
                  className={`text-[12px] ${
                    isNightView ? "text-[#CBD5E1]" : "text-[#475569]"
                  }`}
                >
                  {activeStep.footnote}
                </p>
              )}
            </div>

            <div
              role="tablist"
              aria-label="Pilih layar dalam sehari"
              className="mt-3 grid grid-cols-4 gap-2 border-t pt-3 border-current/12"
            >
              {DAY_STEPS.map((step, idx) => {
                const active = idx === activeIdx;
                return (
                  <button
                    key={step.routeLabel}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => setActiveIdx(idx)}
                    className={`min-h-[44px] rounded-[8px] px-3 text-[14px] font-semibold transition-colors cursor-pointer ${
                      isNightView
                        ? active
                          ? "bg-white text-[#142033]"
                          : "text-[#CBD5E1] hover:bg-white/10"
                        : active
                          ? "bg-[#142033] text-white"
                          : "text-[#475569] hover:bg-[#142033]/6 hover:text-[#142033]"
                    }`}
                  >
                    {step.shortLabel}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      ) : (
        /* Mobile, reduced-motion, or lite fallback: unpinned sequential Android frames */
        <div className="lp-section-space mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
          <div className="max-w-3xl space-y-4">
            <h2 className="lp-section-title text-[#142033]">
              Sehari di kedaimu, dari buka toko sampai tutup kas
            </h2>
            <p className="lp-body-copy text-[#475569]">
              Satu urutan kerja harian yang dicatat di HP, mulai dari kasir sampai laporan malam.
            </p>
          </div>

          <div className="mt-10 space-y-6">
            {DAY_STEPS.map((step) => (
              <article
                key={step.routeLabel}
                data-day-card
                className={`rounded-[12px] border p-5 sm:p-7 ${
                  step.isNight
                    ? "lp-night-surface border-[#142033] bg-[#142033] text-white"
                    : "border-[#142033]/14 bg-white text-[#142033]"
                }`}
              >
                <div className="grid gap-6 md:grid-cols-12 md:items-center">
                  <div className="space-y-2.5 md:col-span-5">
                    <p
                      className={`text-[18px] font-bold tabular-nums ${
                        step.isNight ? "text-[#34D399]" : "text-[#047857]"
                      }`}
                    >
                      {step.time} · {step.shortLabel}
                    </p>
                    <h3 className="text-[22px] font-semibold tracking-[-0.015em]">
                      {step.title}
                    </h3>
                    <p
                      className={`text-[16px] leading-relaxed max-w-[54ch] ${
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

                  <div className="md:col-span-7">
                    <AndroidFrame
                      activeStep={step}
                      isNight={Boolean(step.isNight)}
                    />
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
