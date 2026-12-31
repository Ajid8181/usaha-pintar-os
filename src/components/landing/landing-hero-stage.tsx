"use client";

import { useState } from "react";

type StagePeriod = "today" | "7d" | "month";

const STAGE_DATA: Record<
  StagePeriod,
  {
    label: string;
    periodDesc: string;
    revenue: string;
    revenueDelta: string;
    profit: string;
    margin: string;
    tx: string;
    avgOrder: string;
    peakLabel: string;
    peakX: number;
    peakY: number;
    path: string;
    area: string;
    prevPath: string;
    xLabels: string[];
    recent: Array<{ inv: string; item: string; pay: string; amount: string; status: "Selesai" | "Menipis" }>;
  }
> = {
  today: {
    label: "Hari ini",
    periodDesc: "27 Des 2026",
    revenue: "Rp1.485.000",
    revenueDelta: "+8% vs kemarin",
    profit: "Rp468.000",
    margin: "31,5%",
    tx: "38",
    avgOrder: "Rp39.079",
    peakLabel: "13:00 WIB",
    peakX: 432,
    peakY: 42,
    path: "M 16 146 L 100 132 L 184 96 L 268 112 L 352 68 L 432 42 L 516 82 L 596 66",
    area: "M 16 146 L 100 132 L 184 96 L 268 112 L 352 68 L 432 42 L 516 82 L 596 66 L 596 176 L 16 176 Z",
    prevPath: "M 16 154 L 100 140 L 184 114 L 268 124 L 352 94 L 432 76 L 516 96 L 596 86",
    xLabels: ["08:00", "10:00", "11:00", "12:00", "13:00", "15:00", "17:00", "20:00"],
    recent: [
      { inv: "INV-0148", item: "Kopi Susu Bold (L), Croissant", pay: "Tunai", amount: "Rp34.000", status: "Selesai" },
      { inv: "INV-0147", item: "Es Teh Lemon × 2", pay: "QRIS", amount: "Rp20.000", status: "Selesai" },
      { inv: "Stok", item: "Susu UHT Full Cream — sisa 4 L", pay: "Resep", amount: "Perlu beli", status: "Menipis" },
    ],
  },
  "7d": {
    label: "7 hari",
    periodDesc: "21–27 Des 2026",
    revenue: "Rp9.640.000",
    revenueDelta: "+12% vs pekan lalu",
    profit: "Rp2.980.000",
    margin: "30,9%",
    tx: "241",
    avgOrder: "Rp40.000",
    peakLabel: "Sabtu",
    peakX: 516,
    peakY: 36,
    path: "M 16 128 L 100 112 L 184 122 L 268 88 L 352 94 L 432 68 L 516 36 L 596 58",
    area: "M 16 128 L 100 112 L 184 122 L 268 88 L 352 94 L 432 68 L 516 36 L 596 58 L 596 176 L 16 176 Z",
    prevPath: "M 16 142 L 100 132 L 184 134 L 268 110 L 352 108 L 432 90 L 516 68 L 596 80",
    xLabels: ["Min", "Sen", "Sel", "Rab", "Kam", "Jum", "Sab", "Min"],
    recent: [
      { inv: "INV-0148", item: "Kopi Susu Bold (L), Croissant", pay: "Tunai", amount: "Rp34.000", status: "Selesai" },
      { inv: "INV-0146", item: "Matcha Latte × 2, Roti Bakar", pay: "Transfer", amount: "Rp62.000", status: "Selesai" },
      { inv: "Stok", item: "Susu UHT Full Cream — sisa 4 L", pay: "Resep", amount: "Perlu beli", status: "Menipis" },
    ],
  },
  month: {
    label: "30 hari",
    periodDesc: "Desember 2026",
    revenue: "Rp12.450.000",
    revenueDelta: "+14% vs November",
    profit: "Rp3.820.000",
    margin: "30,7%",
    tx: "318",
    avgOrder: "Rp39.151",
    peakLabel: "Pekan 3",
    peakX: 432,
    peakY: 38,
    path: "M 16 138 L 100 118 L 184 106 L 268 92 L 352 72 L 432 38 L 516 64 L 596 48",
    area: "M 16 138 L 100 118 L 184 106 L 268 92 L 352 72 L 432 38 L 516 64 L 596 48 L 596 176 L 16 176 Z",
    prevPath: "M 16 148 L 100 134 L 184 128 L 268 118 L 352 104 L 432 82 L 516 94 L 596 86",
    xLabels: ["1 Des", "5 Des", "10 Des", "14 Des", "18 Des", "21 Des", "24 Des", "27 Des"],
    recent: [
      { inv: "INV-0148", item: "Kopi Susu Bold (L), Croissant", pay: "Tunai", amount: "Rp34.000", status: "Selesai" },
      { inv: "INV-0145", item: "Paket Kopi Susu × 5 (Grosir)", pay: "QRIS", amount: "Rp75.000", status: "Selesai" },
      { inv: "Stok", item: "Susu UHT Full Cream — sisa 4 L", pay: "Resep", amount: "Perlu beli", status: "Menipis" },
    ],
  },
};

export function LandingHeroStage() {
  const [period, setPeriod] = useState<StagePeriod>("month");
  const current = STAGE_DATA[period];

  return (
    <div className="lp-panel lp-panel-highlight lp-hero-window overflow-hidden rounded-[16px]">
      {/* Window bar */}
      <div className="flex flex-wrap items-center justify-between gap-4 border-b lp-border px-5 py-4 sm:px-6">
        <div className="flex flex-col gap-0.5 sm:flex-row sm:items-baseline sm:gap-3">
          <p className="text-[15px] font-medium lp-ink">Kopi &amp; Warung Nusantara</p>
          <span className="whitespace-nowrap font-mono text-[12px] lp-muted">
            {current.periodDesc}
          </span>
        </div>

        <div
          role="tablist"
          aria-label="Pilih periode pratinjau"
          className="lp-raised inline-flex rounded-[8px] p-1 text-[12px]"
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
                className={`rounded-[6px] px-3 py-1 transition-colors duration-150 cursor-pointer ${
                  active ? "lp-panel lp-ink font-medium" : "lp-muted hover:opacity-80"
                }`}
              >
                {STAGE_DATA[key].label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Compact stat row — numbers only, one height, aligned right */}
      <div className="grid grid-cols-1 divide-y lp-border border-b sm:grid-cols-3 sm:divide-x sm:divide-y-0">
        <div className="px-5 py-5 sm:px-6">
          <p className="text-[13px] lp-muted">Untung bersih</p>
          <p className="mt-2 font-mono text-[28px] leading-none font-medium tabular-nums lp-ink">
            {current.profit}
          </p>
          <p className="mt-2 text-[12px] lp-accent-ink">Margin {current.margin}</p>
        </div>

        <div className="px-5 py-5 sm:px-6">
          <p className="text-[13px] lp-muted">Omzet bersih</p>
          <p className="mt-2 font-mono text-[28px] leading-none font-medium tabular-nums lp-ink">
            {current.revenue}
          </p>
          <p className="mt-2 text-[12px] lp-muted">{current.revenueDelta}</p>
        </div>

        <div className="px-5 py-5 sm:px-6">
          <p className="text-[13px] lp-muted">Transaksi selesai</p>
          <p className="mt-2 font-mono text-[28px] leading-none font-medium tabular-nums lp-ink">
            {current.tx}
          </p>
          <p className="mt-2 text-[12px] lp-muted tabular-nums">
            Rata-rata {current.avgOrder} per struk
          </p>
        </div>
      </div>

      {/* Main area: primary chart (2/3) + quiet activity ledger (1/3) */}
      <div className="grid grid-cols-1 lg:grid-cols-12">
        <div className="border-b lp-border px-5 py-5 sm:px-6 lg:col-span-7 lg:border-r lg:border-b-0">
          <div className="mb-4 flex items-center justify-between gap-2 text-[12px]">
            <span className="lp-ink-2">Tren omzet dibanding periode sebelumnya</span>
            <span className="font-mono lp-muted">Puncak {current.peakLabel}</span>
          </div>

          <svg
            viewBox="0 0 612 200"
            className="h-44 w-full sm:h-48"
            role="img"
            aria-label={`Grafik tren omzet periode ${current.label}`}
          >
            <defs>
              <linearGradient id="lpChartFill" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#10b981" stopOpacity="0.22" />
                <stop offset="100%" stopColor="#10b981" stopOpacity="0" />
              </linearGradient>
            </defs>
            <g stroke="currentColor" strokeOpacity="0.08" strokeWidth="1">
              <line x1="16" y1="40" x2="596" y2="40" />
              <line x1="16" y1="86" x2="596" y2="86" />
              <line x1="16" y1="132" x2="596" y2="132" />
              <line x1="16" y1="176" x2="596" y2="176" />
            </g>
            {/* Previous period quiet reference line */}
            <path
              d={current.prevPath}
              fill="none"
              stroke="currentColor"
              strokeOpacity="0.24"
              strokeWidth="1.5"
              strokeDasharray="4 4"
            />
            <path d={current.area} fill="url(#lpChartFill)" />
            <path
              d={current.path}
              fill="none"
              stroke="var(--lp-accent)"
              strokeWidth="2.2"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            <circle
              cx={current.peakX}
              cy={current.peakY}
              r="4"
              fill="var(--lp-accent)"
              stroke="var(--lp-surface)"
              strokeWidth="2"
            />
            <g className="font-mono" fill="currentColor" fillOpacity="0.5" fontSize="11">
              {current.xLabels.map((lbl, idx) => (
                <text
                  key={`${period}-${idx}`}
                  x={16 + idx * 82.8}
                  y="196"
                  textAnchor={idx === 0 ? "start" : idx === current.xLabels.length - 1 ? "end" : "middle"}
                >
                  {lbl}
                </text>
              ))}
            </g>
          </svg>
        </div>

        <div className="px-5 py-5 sm:px-6 lg:col-span-5">
          <div className="mb-3 flex items-center justify-between text-[12px]">
            <span className="lp-ink-2">Aktivitas terbaru</span>
            <span className="font-mono lp-muted">Data simulasi</span>
          </div>
          <ul className="divide-y lp-border">
            {current.recent.map((row) => (
              <li
                key={row.inv + row.item}
                className={`flex min-h-[52px] items-center justify-between gap-3 py-3 text-[13px] ${
                  row.status === "Menipis" ? "lp-active-rule pl-3" : ""
                }`}
              >
                <div className="min-w-0">
                  <p className="truncate font-medium lp-ink">{row.item}</p>
                  <p className="font-mono text-[12px] lp-muted">
                    {row.inv} · {row.pay}
                  </p>
                </div>
                <span
                  className={`shrink-0 font-mono text-[12px] tabular-nums ${
                    row.status === "Menipis" ? "lp-warning-ink" : "lp-ink-2"
                  }`}
                >
                  {row.amount}
                </span>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  );
}
