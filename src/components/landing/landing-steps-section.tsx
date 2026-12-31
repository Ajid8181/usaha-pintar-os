"use client";

import { useRef } from "react";
import { useGSAP } from "@gsap/react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { Smartphone } from "lucide-react";
import { MOTION_EASE, useMotionCapabilities } from "@/lib/landing-motion";

gsap.registerPlugin(ScrollTrigger, useGSAP);

const STEPS = [
  {
    num: "01",
    title: "Daftar akun",
    desc: "Gunakan email atau akun Google, lalu beri nama toko atau warung kamu. Tanpa kartu kredit.",
  },
  {
    num: "02",
    title: "Isi produk",
    desc: "Masukkan menu satu per satu, unggah lewat CSV, atau atur resep bahan untuk kedai kopi.",
  },
  {
    num: "03",
    title: "Catat penjualan",
    desc: "Buka kasir di HP, cetak atau kirim struk lewat WhatsApp, lalu cek untung bersih tiap malam.",
  },
];

export function LandingStepsSection() {
  const sectionRef = useRef<HTMLElement | null>(null);
  const lineHRef = useRef<HTMLDivElement | null>(null);
  const lineVRef = useRef<HTMLDivElement | null>(null);
  const motion = useMotionCapabilities();

  useGSAP(
    () => {
      if (motion.reduced || !sectionRef.current) return;
      if (lineHRef.current) {
        gsap.fromTo(
          lineHRef.current,
          { scaleX: 0 },
          {
            scaleX: 1,
            duration: 0.7,
            ease: MOTION_EASE,
            scrollTrigger: {
              trigger: sectionRef.current,
              start: "top 75%",
              once: true,
            },
          }
        );
      }
      if (lineVRef.current) {
        gsap.fromTo(
          lineVRef.current,
          { scaleY: 0 },
          {
            scaleY: 1,
            duration: 0.7,
            ease: MOTION_EASE,
            scrollTrigger: {
              trigger: sectionRef.current,
              start: "top 80%",
              once: true,
            },
          }
        );
      }
    },
    { scope: sectionRef, dependencies: [motion.reduced], revertOnUpdate: true }
  );

  return (
    <section
      id="mulai"
      ref={sectionRef}
      className="lp-anchor border-y border-[#142033]/12 bg-white py-20 sm:py-24"
    >
      <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
        <div className="max-w-2xl space-y-3">
          <h2 className="lp-section-title text-[#142033]">
            Mulai dalam tiga langkah
          </h2>
          <p className="text-[16px] leading-relaxed text-[#475569]">
            Dari pendaftaran sampai transaksi pertama bisa selesai dalam hitungan menit lewat HP.
          </p>
        </div>

        {/* Desktop horizontal connected track */}
        <div className="relative mt-12">
          <div
            aria-hidden="true"
            className="hidden md:block absolute top-5 left-0 right-0 h-[2px] bg-[#142033]/12"
          >
            <div
              ref={lineHRef}
              className="h-full w-full origin-left bg-[#059669]"
              style={{ transform: motion.reduced ? "scaleX(1)" : "scaleX(0)" }}
            />
          </div>

          {/* Mobile vertical connected track */}
          <div
            aria-hidden="true"
            className="md:hidden absolute top-4 bottom-4 left-5 w-[2px] bg-[#142033]/12"
          >
            <div
              ref={lineVRef}
              className="h-full w-full origin-top bg-[#059669]"
              style={{ transform: motion.reduced ? "scaleY(1)" : "scaleY(0)" }}
            />
          </div>

          <ol className="relative grid gap-8 md:grid-cols-3 md:gap-8">
            {STEPS.map((step) => (
              <li
                key={step.num}
                className="relative flex items-start gap-4 md:flex-col md:gap-4"
              >
                <span className="relative z-10 flex h-10 w-10 shrink-0 items-center justify-center rounded-full border-2 border-[#047857] bg-white text-[13px] font-bold text-[#047857] tabular-nums">
                  {step.num}
                </span>
                <div className="space-y-1.5 pt-1 md:pt-0">
                  <h3 className="text-[19px] font-semibold text-[#142033]">
                    {step.title}
                  </h3>
                  <p className="text-[15px] leading-relaxed text-[#475569]">
                    {step.desc}
                  </p>
                </div>
              </li>
            ))}
          </ol>
        </div>

        {/* Android Home Screen Install Hint */}
        <div className="mt-12 flex items-start gap-3 rounded-[8px] border border-[#142033]/14 bg-[#F2F6F4] p-4 sm:p-5">
          <Smartphone
            className="mt-0.5 h-5 w-5 shrink-0 stroke-[1.75] text-[#047857]"
            aria-hidden="true"
          />
          <div className="space-y-1 text-[14px] leading-relaxed text-[#475569]">
            <p className="font-semibold text-[#142033]">
              Pasang ke layar utama HP Android
            </p>
            <p>
              Buka Usaha Pintar OS di Chrome HP, ketuk menu titik tiga di kanan atas, lalu pilih Tambahkan ke layar utama. Ikon toko akan muncul seperti aplikasi biasa.
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}
