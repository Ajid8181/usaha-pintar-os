"use client";

import { useState } from "react";
import { AlertTriangle, CheckCircle2, ReceiptText } from "lucide-react";

type StagePeriod = "today" | "7d" | "month";

const STAGE_DATA: Record<
  StagePeriod,
  {
    label: string;
    revenue: string;
    profit: string;
    margin: string;
    tx: string;
    peakLabel: string;
    peakX: number;
    peakY: number;
    path: string;
    area: string;
  }
> = {
  today: {
    label: "Hari Ini",
    revenue: "Rp1.485.000",
    profit: "Rp468.000",
    margin: "31,5%",
    tx: "38 transaksi",
    peakLabel: "13:00 WIB",
    peakX: 242,
    peakY: 36,
    path: "M 8 86 L 64 78 L 122 52 L 182 64 L 242 36 L 302 58 L 352 48",
    area: "M 8 86 L 64 78 L 122 52 L 182 64 L 242 36 L 302 58 L 352 48 L 352 108 L 8 108 Z",
  },
  "7d": {
    label: "7 Hari",
    revenue: "Rp9.640.000",
    profit: "Rp2.980.000",
    margin: "30,9%",
    tx: "241 transaksi",
    peakLabel: "Sabtu",
    peakX: 302,
    peakY: 26,
    path: "M 8 76 L 64 62 L 122 69 L 182 48 L 242 54 L 302 26 L 352 40",
    area: "M 8 76 L 64 62 L 122 69 L 182 48 L 242 54 L 302 26 L 352 40 L 352 108 L 8 108 Z",
  },
  month: {
    label: "30 Hari",
    revenue: "Rp12.450.000",
    profit: "Rp3.820.000",
    margin: "30,7%",
    tx: "318 transaksi",
    peakLabel: "Pekan 3",
    peakX: 242,
    peakY: 28,
    path: "M 8 82 L 64 68 L 122 58 L 182 42 L 242 28 L 302 44 L 352 34",
    area: "M 8 82 L 64 68 L 122 58 L 182 42 L 242 28 L 302 44 L 352 34 L 352 108 L 8 108 Z",
  },
};

export function LandingHeroStage() {
  const [period, setPeriod] = useState<StagePeriod>("month");
  const current = STAGE_DATA[period];

  return (
    <div className="relative mx-auto w-full max-w-[520px] pt-2 pb-4 sm:pt-14 sm:pb-14">
      {/* Main glass dashboard window */}
      <div className="landing-surface relative rounded-[26px] p-5 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b landing-hairline pb-4">
          <div>
            <p className="font-mono text-[10px] font-semibold uppercase tracking-[0.14em] landing-accent-ink">
              Ringkasan Simulasi
            </p>
            <p className="mt-0.5 text-sm font-bold tracking-tight">Kopi &amp; Warung Nusantara</p>
          </div>
          <div
            role="tablist"
            aria-label="Pilih periode simulasi"
            className="landing-surface-subtle inline-flex rounded-xl p-1 text-[10.5px] font-semibold sm:text-[11px]"
          >
            {(["today", "7d", "month"] as StagePeriod[]).map((key) => {
              const active = period === key;
              return (
                <button
                  key={key}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setPeriod(key)}
                  className={`rounded-lg px-2.5 py-1 transition cursor-pointer ${
                    active
                      ? "bg-emerald-500 text-emerald-950 shadow-xs"
                      : "landing-muted hover:text-emerald-500"
                  }`}
                >
                  {STAGE_DATA[key].label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Hero KPI */}
        <div className="mt-4 flex items-end justify-between gap-3">
          <div>
            <p className="text-xs landing-muted">Untung Bersih ({current.label})</p>
            <p
              key={`${period}-profit`}
              className="mt-1 font-mono text-2xl font-extrabold tracking-tight sm:text-3xl animate-pop-in"
            >
              {current.profit}
            </p>
          </div>
          <span className="shrink-0 rounded-full border border-emerald-500/30 bg-emerald-500/12 px-2.5 py-1 font-mono text-[11px] font-bold landing-accent-ink">
            Margin {current.margin}
          </span>
        </div>

        {/* Animated SVG Curve */}
        <div className="mt-4 overflow-hidden rounded-2xl landing-surface-subtle px-3 pt-3 pb-2">
          <div className="mb-1 flex items-center justify-between text-[11px]">
            <span className="landing-muted">Ritme penjualan</span>
            <span className="font-mono font-semibold text-amber-500">
              Puncak: {current.peakLabel}
            </span>
          </div>
          <svg
            viewBox="0 0 360 112"
            className="h-28 w-full"
            role="img"
            aria-label={`Grafik tren penjualan periode ${current.label}`}
          >
            <defs>
              <linearGradient id="heroStageArea" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#10B981" stopOpacity="0.38" />
                <stop offset="100%" stopColor="#10B981" stopOpacity="0.02" />
              </linearGradient>
            </defs>
            <line x1="8" y1="30" x2="352" y2="30" stroke="currentColor" strokeOpacity="0.08" />
            <line x1="8" y1="68" x2="352" y2="68" stroke="currentColor" strokeOpacity="0.08" />
            <path d={current.area} fill="url(#heroStageArea)" className="transition-all duration-500" />
            <path
              d={current.path}
              fill="none"
              stroke="#10B981"
              strokeWidth="2.8"
              strokeLinecap="round"
              strokeLinejoin="round"
              className="transition-all duration-500"
            />
            <circle
              cx={current.peakX}
              cy={current.peakY}
              r="5"
              fill="#F59E0B"
              stroke="#04120D"
              strokeWidth="2"
              className="transition-all duration-500"
            />
          </svg>
        </div>

        {/* Bottom 2 compact metrics */}
        <div className="mt-4 grid grid-cols-2 gap-3">
          <div className="rounded-xl landing-surface-subtle p-3">
            <p className="text-[11px] landing-muted">Omzet Bersih</p>
            <p key={`${period}-rev`} className="mt-0.5 font-mono text-sm font-bold animate-pop-in">
              {current.revenue}
            </p>
          </div>
          <div className="rounded-xl landing-surface-subtle p-3">
            <p className="text-[11px] landing-muted">Transaksi Selesai</p>
            <p key={`${period}-tx`} className="mt-0.5 font-mono text-sm font-bold animate-pop-in">
              {current.tx}
            </p>
          </div>
        </div>
      </div>

      {/* Floating low-stock alert pill (top-right, clear of period tabs) */}
      <div className="landing-surface landing-float hidden items-center gap-2.5 rounded-2xl px-3.5 py-2.5 text-xs shadow-xl sm:flex sm:absolute sm:top-0 sm:-right-3">
        <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-amber-500/15 text-amber-500">
          <AlertTriangle className="h-4 w-4" aria-hidden="true" />
        </span>
        <div>
          <p className="font-bold leading-tight">Susu UHT menipis</p>
          <p className="font-mono text-[11px] text-amber-500">Sisa 4 liter · belanja ulang</p>
        </div>
      </div>

      {/* Floating thermal receipt confirmation (bottom-left, clear of metrics) */}
      <div className="landing-surface landing-float-delayed mt-3 flex items-center gap-3 rounded-2xl px-4 py-3 text-xs shadow-xl sm:mt-0 sm:absolute sm:bottom-0 sm:-left-6">
        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-emerald-500/15 landing-accent-ink">
          <ReceiptText className="h-4 w-4" aria-hidden="true" />
        </span>
        <div className="min-w-0">
          <p className="flex items-center gap-1.5 font-bold">
            <CheckCircle2 className="h-3.5 w-3.5 text-emerald-500" aria-hidden="true" />
            INV-2026-0148 selesai
          </p>
          <p className="font-mono text-[11px] landing-muted">
            Tunai Rp50.000 → Kembali <strong className="text-amber-500">Rp16.000</strong>
          </p>
        </div>
      </div>
    </div>
  );
}
