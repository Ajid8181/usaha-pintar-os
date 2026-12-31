"use client";

import { useRef } from "react";
import Image from "next/image";
import { useGSAP } from "@gsap/react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { MOTION_EASE, useMotionCapabilities } from "@/lib/landing-motion";

gsap.registerPlugin(ScrollTrigger, useGSAP);

interface HighlightTile {
  id: string;
  title: string;
  sentence: string;
  routeLabel: string;
  src: string;
  width: number;
  height: number;
  alt: string;
  spanClass: string;
}

const HIGHLIGHTS: HighlightTile[] = [
  {
    id: "kasir",
    title: "Kasir",
    sentence: "Catat tunai, QRIS, transfer, atau debit dengan kembalian langsung terhitung.",
    routeLabel: "/pos",
    src: "/images/app/pos.jpg",
    width: 1596,
    height: 998,
    alt: "Tangkapan layar halaman Kasir Usaha Pintar OS",
    spanClass: "lg:col-span-7",
  },
  {
    id: "shift",
    title: "Shift dan tutup kas",
    sentence: "Catat modal awal laci lalu cocokkan uang fisik saat tutup toko.",
    routeLabel: "/shifts",
    src: "/images/app/shifts.jpg",
    width: 1601,
    height: 895,
    alt: "Tangkapan layar halaman Shift Kasir dan Tutup Kas Usaha Pintar OS",
    spanClass: "lg:col-span-5",
  },
  {
    id: "produk",
    title: "Produk dan margin",
    sentence: "Pantau modal, harga jual, margin, dan jumlah stok dalam satu tabel.",
    routeLabel: "/products",
    src: "/images/app/products.jpg",
    width: 1598,
    height: 996,
    alt: "Tangkapan layar halaman Daftar Produk Usaha Pintar OS",
    spanClass: "lg:col-span-5",
  },
  {
    id: "laporan-tile",
    title: "Laporan untung bersih",
    sentence: "Lihat penjualan bersih, modal barang, beban operasional, dan unduh CSV.",
    routeLabel: "/reports",
    src: "/images/app/reports.jpg",
    width: 1597,
    height: 997,
    alt: "Tangkapan layar halaman Laporan Keuangan Usaha Pintar OS",
    spanClass: "lg:col-span-7",
  },
];

export function LandingHighlightsBento() {
  const sectionRef = useRef<HTMLElement | null>(null);
  const motion = useMotionCapabilities();

  useGSAP(
    () => {
      if (motion.reduced || !sectionRef.current) return;
      const cards = gsap.utils.toArray<HTMLElement>("[data-highlight-tile]");
      gsap.fromTo(
        cards,
        { y: 18, opacity: 0.92 },
        {
          y: 0,
          opacity: 1,
          duration: 0.72,
          stagger: 0.08,
          ease: MOTION_EASE,
          clearProps: "transform",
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
      id="sorotan"
      ref={sectionRef}
      className="lp-anchor lp-section-space mx-auto max-w-6xl px-4 sm:px-6 lg:px-8"
    >
      <div className="max-w-3xl space-y-4">
        <h2 className="lp-section-title text-[#142033]">Sorotan sekilas</h2>
        <p className="lp-body-copy text-[#475569]">
          Empat layar utama yang kamu pakai setiap hari dari buka kasir sampai cek untung bersih.
        </p>
      </div>

      <div className="mt-12 grid grid-cols-1 gap-5 sm:gap-6 lg:grid-cols-12">
        {HIGHLIGHTS.map((tile) => (
          <article
            key={tile.id}
            data-highlight-tile
            className={`lp-surface-card flex flex-col justify-between overflow-hidden ${tile.spanClass}`}
          >
            <div className="space-y-2 p-6 pb-5">
              <div className="flex items-baseline justify-between gap-3">
                <h3 className="text-[20px] font-semibold tracking-[-0.015em] text-[#142033]">
                  {tile.title}
                </h3>
                <span className="text-[12px] font-medium text-[#475569] tabular-nums">
                  {tile.routeLabel}
                </span>
              </div>
              <p className="text-[17px] leading-[1.55] text-[#475569] max-w-[54ch]">
                {tile.sentence}
              </p>
            </div>

            <div className="flex flex-1 items-center px-4 pb-4 sm:px-5 sm:pb-5">
              <div className="w-full overflow-hidden rounded-[8px] border border-[#142033]/12 bg-[#04120D]">
                <Image
                  src={tile.src}
                  alt={tile.alt}
                  width={tile.width}
                  height={tile.height}
                  loading="lazy"
                  sizes="(max-width: 1024px) 100vw, 640px"
                  className="block h-auto w-full object-contain"
                />
              </div>
            </div>
          </article>
        ))}
      </div>
    </section>
  );
}
