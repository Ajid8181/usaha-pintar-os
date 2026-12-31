"use client";

import { useRef } from "react";
import Image from "next/image";
import { useGSAP } from "@gsap/react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useMotionCapabilities } from "@/lib/landing-motion";

gsap.registerPlugin(ScrollTrigger, useGSAP);

const REPORT_POINTS = [
  {
    title: "Pisah stok dan beban",
    desc: "Belanja bahan baku masuk arus kas, laporan untung bersih tetap rapi tanpa terpotong dua kali.",
  },
  {
    title: "Unduh CSV dan cetak PDF",
    desc: "Data penjualan, produk, pengeluaran, dan pelanggan bisa diekspor ke CSV atau disimpan sebagai PDF lewat browser.",
  },
  {
    title: "Catatan pajak estimasi",
    desc: "Angka pajak di aplikasi bersifat perkiraan dari data yang kamu catat, bukan nasihat pajak resmi.",
  },
];

export function LandingReportSection() {
  const sectionRef = useRef<HTMLElement | null>(null);
  const zoomTargetRef = useRef<HTMLDivElement | null>(null);
  const motion = useMotionCapabilities();

  // Satu gerak utama di layar ini: zoom pelan ke baris Untung Bersih saat discroll (desktop >= 1024px).
  useGSAP(
    () => {
      if (!sectionRef.current || !zoomTargetRef.current || !motion.allowPin) {
        return;
      }

      gsap.fromTo(
        zoomTargetRef.current,
        { scale: 1 },
        {
          scale: 1.24,
          ease: "power3.out",
          transformOrigin: "96% 94%",
          scrollTrigger: {
            trigger: sectionRef.current,
            start: "top 60%",
            end: "bottom 55%",
            scrub: 0.45,
          },
        }
      );
    },
    { scope: sectionRef, dependencies: [motion.allowPin], revertOnUpdate: true }
  );

  return (
    <section
      id="laporan"
      ref={sectionRef}
      className="lp-anchor lp-section-space border-y border-[#142033]/14 bg-white"
    >
      <div className="mx-auto grid max-w-6xl gap-12 px-4 sm:px-6 lg:grid-cols-12 lg:items-center lg:px-8">
        <div className="space-y-6 lg:col-span-5">
          <div className="space-y-4">
            <h2 className="lp-section-title text-[#142033]">
              Laporan siap cetak kapan kamu butuh
            </h2>
            <p className="lp-body-copy text-[#475569]">
              Lihat ringkasan uang masuk, modal barang terjual, dan beban operasional per tanggal sesuai zona waktu WIB, WITA, atau WIT.
            </p>
          </div>

          <ul className="divide-y divide-[#142033]/14 border-y border-[#142033]/14">
            {REPORT_POINTS.map((pt) => (
              <li key={pt.title} className="space-y-1 py-4">
                <h3 className="text-[16px] font-semibold text-[#142033]">
                  {pt.title}
                </h3>
                <p className="text-[15px] leading-relaxed text-[#475569]">
                  {pt.desc}
                </p>
              </li>
            ))}
          </ul>
        </div>

        <div className="lg:col-span-7">
          <div className="lp-receipt-paper lp-tear-bottom rounded-t-[12px] border border-[#142033]/14 bg-[#F2F6F4] p-4 sm:p-5">
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2 border-b border-dashed border-[#142033]/20 pb-3 text-[13px]">
              <span className="font-semibold text-[#142033]">Laporan untung dan rugi</span>
              <span className="text-[12px] text-[#475569] tabular-nums">
                Tangkapan layar asli · /reports
              </span>
            </div>
            <div className="overflow-hidden rounded-[8px] border border-[#142033]/14 bg-[#04120D]">
              <div
                ref={zoomTargetRef}
                className="will-change-transform"
                style={{ transformOrigin: "96% 94%" }}
              >
                <Image
                  src="/images/app/reports.jpg"
                  alt="Tampilan Laporan Keuangan Usaha Pintar OS dengan penjualan kotor, HPP, beban operasional, untung bersih, tombol Unduh CSV, dan Simpan atau Cetak PDF"
                  width={1597}
                  height={997}
                  loading="lazy"
                  sizes="(max-width: 1024px) 100vw, 660px"
                  className="block h-auto w-full object-contain"
                />
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
