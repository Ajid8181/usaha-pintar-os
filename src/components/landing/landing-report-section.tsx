"use client";

import { useRef } from "react";
import { useGSAP } from "@gsap/react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { MOTION_EASE, useMotionCapabilities } from "@/lib/landing-motion";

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
  const sheetRef = useRef<HTMLDivElement | null>(null);
  const motion = useMotionCapabilities();

  useGSAP(
    () => {
      if (!sheetRef.current || motion.reduced) return;
      gsap.fromTo(
        sheetRef.current,
        { clipPath: "inset(0% 0% 72% 0%)", y: 12 },
        {
          clipPath: "inset(0% 0% 0% 0%)",
          y: 0,
          duration: 0.6,
          ease: MOTION_EASE,
          clearProps: "clipPath,transform",
          scrollTrigger: {
            trigger: sheetRef.current,
            start: "top 85%",
            once: true,
          },
        }
      );
    },
    { scope: sheetRef, dependencies: [motion.reduced], revertOnUpdate: true }
  );

  return (
    <section
      id="laporan"
      className="lp-anchor border-y border-[#142033]/12 bg-white py-20 sm:py-24"
    >
      <div className="mx-auto grid max-w-6xl gap-12 px-4 sm:px-6 lg:grid-cols-12 lg:items-center lg:px-8">
        <div className="space-y-6 lg:col-span-5">
          <div className="space-y-3">
            <h2 className="lp-section-title text-[#142033]">
              Laporan siap cetak kapan kamu butuh
            </h2>
            <p className="text-[16px] leading-relaxed text-[#475569]">
              Lihat ringkasan uang masuk, modal barang terjual, dan beban operasional per tanggal sesuai zona waktu WIB, WITA, atau WIT.
            </p>
          </div>

          <ul className="divide-y divide-[#142033]/12 border-y border-[#142033]/12">
            {REPORT_POINTS.map((pt) => (
              <li key={pt.title} className="py-4 space-y-1">
                <h3 className="text-[16px] font-semibold text-[#142033]">
                  {pt.title}
                </h3>
                <p className="text-[14px] leading-relaxed text-[#475569]">
                  {pt.desc}
                </p>
              </li>
            ))}
          </ul>
        </div>

        <div className="lg:col-span-7">
          <div
            ref={sheetRef}
            className="lp-receipt-paper lp-tear-bottom rounded-t-[6px] border border-[#142033]/14 bg-[#F2F6F4] p-6 sm:p-8"
          >
            <div className="mb-4 flex flex-wrap items-center justify-between gap-2 border-b border-dashed border-[#142033]/20 pb-3 text-[13px]">
              <span className="font-semibold text-[#142033]">Laporan untung dan rugi</span>
              <span className="text-[12px] text-[#475569]">
                Menunggu screenshot asli
              </span>
            </div>
            <div className="flex aspect-[16/10] w-full flex-col items-center justify-center rounded-[6px] border border-dashed border-[#142033]/26 bg-white p-6 text-center">
              <p className="text-[15px] font-semibold text-[#142033]">
                Slot screenshot asli: /reports
              </p>
              <p className="mt-2 max-w-md text-[13px] text-[#475569]">
                Ruang ini disiapkan untuk tangkapan layar halaman laporan asli beserta tombol Unduh CSV dan Simpan atau Cetak PDF.
              </p>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
