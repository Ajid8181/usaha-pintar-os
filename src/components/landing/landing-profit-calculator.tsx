"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import {
  CALCULATOR_DEFAULTS,
  computeNetProfit,
  formatRupiahInt,
} from "@/lib/landing-receipt-data";
import { trackLandingCta } from "@/lib/landing-analytics";
import { useMotionCapabilities } from "@/lib/landing-motion";

export function LandingProfitCalculator() {
  const [revenue, setRevenue] = useState<number>(CALCULATOR_DEFAULTS.revenue);
  const [cogs, setCogs] = useState<number>(CALCULATOR_DEFAULTS.cogs);
  const [operating, setOperating] = useState<number>(CALCULATOR_DEFAULTS.operating);

  const netProfit = computeNetProfit(revenue, cogs, operating);
  const isLoss = netProfit < 0;
  const marginPct = revenue > 0 ? ((netProfit / revenue) * 100).toFixed(1).replace(".", ",") : "0,0";

  const [displayNet, setDisplayNet] = useState<number>(netProfit);
  const prevNetRef = useRef<number>(netProfit);
  const motion = useMotionCapabilities();

  useEffect(() => {
    const fromVal = prevNetRef.current;
    const toVal = netProfit;
    prevNetRef.current = toVal;
    if (fromVal === toVal) return;

    if (motion.reduced) {
      const id = window.requestAnimationFrame(() => setDisplayNet(toVal));
      return () => window.cancelAnimationFrame(id);
    }

    const start = performance.now();
    const dur = 240;
    let rafId = 0;

    const tick = (now: number) => {
      const t = Math.min(1, (now - start) / dur);
      const eased = 1 - Math.pow(1 - t, 3);
      setDisplayNet(Math.round(fromVal + (toVal - fromVal) * eased));
      if (t < 1) rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(rafId);
  }, [netProfit, motion.reduced]);

  // Waterfall geometry in SVG viewBox height 264 (always keeps labels clear even on huge losses)
  const grossAfterCogs = revenue - cogs;
  const maxMag = Math.max(
    1,
    revenue,
    Math.abs(grossAfterCogs),
    Math.abs(netProfit),
    cogs + operating
  );
  const zeroY = isLoss ? 112 : 196;
  const scale = (isLoss ? 86 : 168) / maxMag;

  function barRect(startVal: number, endVal: number) {
    const topVal = Math.max(startVal, endVal);
    const botVal = Math.min(startVal, endVal);
    const y = zeroY - topVal * scale;
    const h = Math.max(3, (topVal - botVal) * scale);
    return { y, h };
  }

  const bars = [
    {
      key: "rev",
      label: "Omzet",
      val: revenue,
      color: "#142033",
      ...barRect(0, revenue),
    },
    {
      key: "cogs",
      label: "Modal bahan",
      val: -cogs,
      color: "#9A4D06",
      ...barRect(revenue, grossAfterCogs),
    },
    {
      key: "op",
      label: "Operasional",
      val: -operating,
      color: "#475569",
      ...barRect(grossAfterCogs, netProfit),
    },
    {
      key: "net",
      label: isLoss ? "Rugi" : "Untung bersih",
      val: netProfit,
      color: isLoss ? "#B42318" : "#059669",
      ...barRect(0, netProfit),
    },
  ];

  function parseNumeric(raw: string, max: number): number {
    const digits = raw.replace(/[^0-9]/g, "");
    if (!digits) return 0;
    return Math.min(max, Math.max(0, Number.parseInt(digits, 10)));
  }

  return (
    <section
      id="kalkulator"
      className="lp-anchor mx-auto max-w-6xl px-4 py-20 sm:px-6 sm:py-24 lg:px-8"
    >
      <div className="max-w-2xl space-y-3">
        <h2 className="lp-section-title text-[#142033]">
          Hitung untung bersih usahamu sendiri
        </h2>
        <p className="text-[16px] leading-relaxed text-[#475569]">
          Geser angka di bawah untuk melihat bagaimana omzet dipotong modal bahan dan biaya operasional.
        </p>
      </div>

      {/* Full-width giant net profit figure */}
      <div className="mt-10 border-y border-[#142033]/14 py-8 sm:py-10">
        <p className="text-[15px] font-semibold text-[#475569]">
          {isLoss ? "Rugi harian" : "Untung bersih harian"}
        </p>
        <p
          aria-hidden="true"
          className={`mt-2 text-[clamp(2.6rem,9.5vw,6.4rem)] font-extrabold leading-[0.95] tracking-[-0.035em] tabular-nums ${
            isLoss ? "text-[#B42318]" : "text-[#047857]"
          }`}
        >
          {formatRupiahInt(displayNet)}
        </p>
        <p className="sr-only" aria-live="polite">
          {isLoss ? `Rugi ${formatRupiahInt(netProfit)}` : `Untung bersih ${formatRupiahInt(netProfit)}`}
        </p>
        <p className="mt-3 text-[14px] text-[#475569]">
          {revenue > 0
            ? `Margin ${marginPct}% dari omzet ${formatRupiahInt(revenue)}`
            : "Masukkan omzet untuk melihat margin."}
        </p>
      </div>

      <div className="mt-10 grid gap-10 lg:grid-cols-12 lg:items-start">
        {/* Controls */}
        <div className="space-y-6 lg:col-span-5">
          {[
            {
              id: "calc-revenue",
              label: "Omzet harian",
              value: revenue,
              max: CALCULATOR_DEFAULTS.maxRevenue,
              setter: setRevenue,
            },
            {
              id: "calc-cogs",
              label: "Modal bahan (HPP)",
              value: cogs,
              max: CALCULATOR_DEFAULTS.maxCogs,
              setter: setCogs,
            },
            {
              id: "calc-op",
              label: "Biaya operasional",
              value: operating,
              max: CALCULATOR_DEFAULTS.maxOperating,
              setter: setOperating,
            },
          ].map((ctrl) => (
            <div key={ctrl.id} className="space-y-2">
              <div className="flex items-center justify-between gap-4">
                <label
                  htmlFor={ctrl.id}
                  className="text-[14px] font-semibold text-[#142033]"
                >
                  {ctrl.label}
                </label>
                <div className="flex items-center rounded-[6px] border border-[#142033]/20 bg-white px-2.5">
                  <span className="text-[13px] font-medium text-[#475569]">Rp</span>
                  <input
                    id={`${ctrl.id}-num`}
                    type="text"
                    inputMode="numeric"
                    aria-label={`Nominal ${ctrl.label}`}
                    value={ctrl.value.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ".")}
                    onChange={(e) => ctrl.setter(parseNumeric(e.target.value, ctrl.max))}
                    className="h-11 w-28 bg-transparent pl-1 text-right text-[14px] font-semibold text-[#142033] tabular-nums focus:outline-none"
                  />
                </div>
              </div>
              <div className="flex min-h-[32px] items-center">
                <input
                  id={ctrl.id}
                  type="range"
                  min={0}
                  max={ctrl.max}
                  step={CALCULATOR_DEFAULTS.step}
                  value={ctrl.value}
                  onChange={(e) => ctrl.setter(Number(e.target.value))}
                  className="lp-range"
                />
              </div>
            </div>
          ))}

          <p className="text-[13px] leading-relaxed text-[#475569]">
            Belanja stok baru dicatat di arus kas dan tidak ikut dipotong di sini supaya tidak terhitung dua kali dengan modal bahan.
          </p>

          <div className="pt-1">
            <Link
              href="/register"
              onClick={() => trackLandingCta("cta_register_calc", "calculator")}
              className="lp-cta-primary w-full sm:w-auto"
            >
              Daftar gratis
            </Link>
          </div>
        </div>

        {/* SVG Waterfall Chart */}
        <div className="rounded-[10px] border border-[#142033]/14 bg-white p-5 sm:p-7 lg:col-span-7">
          <div className="mb-4 flex items-center justify-between gap-2 text-[13px] text-[#475569]">
            <span className="font-semibold text-[#142033]">Alur potongan omzet</span>
            <span className="text-[12px] tabular-nums">Integer rupiah</span>
          </div>

          <svg
            viewBox="0 0 560 264"
            className="w-full"
            role="img"
            aria-label={`Grafik waterfall: omzet ${formatRupiahInt(revenue)}, modal bahan ${formatRupiahInt(cogs)}, operasional ${formatRupiahInt(operating)}, ${isLoss ? "rugi" : "untung bersih"} ${formatRupiahInt(netProfit)}`}
          >
            {/* Baseline zero line */}
            <line
              x1="20"
              y1={zeroY}
              x2="540"
              y2={zeroY}
              stroke="rgba(20, 32, 51, 0.28)"
              strokeWidth="1"
            />
            {bars.map((bar, idx) => {
              const x = 36 + idx * 128;
              return (
                <g key={bar.key}>
                  <g
                    style={{
                      transform: `translateY(${bar.y}px)`,
                      transition: motion.reduced
                        ? "none"
                        : "transform 260ms cubic-bezier(0.22, 1, 0.36, 1)",
                    }}
                  >
                    <rect
                      x={x}
                      y={0}
                      width="88"
                      height="100"
                      rx="4"
                      fill={bar.color}
                      style={{
                        transform: `scaleY(${bar.h / 100})`,
                        transformOrigin: `${x}px 0px`,
                        transition: motion.reduced
                          ? "none"
                          : "transform 260ms cubic-bezier(0.22, 1, 0.36, 1), fill 180ms ease",
                      }}
                    />
                  </g>
                  <text
                    x={x + 44}
                    y={230}
                    textAnchor="middle"
                    fontSize="12"
                    fontWeight="600"
                    fill="#142033"
                  >
                    {bar.label}
                  </text>
                  <text
                    x={x + 44}
                    y={248}
                    textAnchor="middle"
                    fontSize="11"
                    fontWeight="500"
                    fill={bar.key === "net" && isLoss ? "#B42318" : "#475569"}
                    style={{ fontVariantNumeric: "tabular-nums" }}
                  >
                    {formatRupiahInt(bar.val)}
                  </text>
                </g>
              );
            })}
          </svg>
        </div>
      </div>
    </section>
  );
}
