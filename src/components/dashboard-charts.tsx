"use client";

import { useState } from "react";
import { formatIDR } from "@/lib/utils";
import type { DailySeriesPoint } from "@/lib/finance";

interface DashboardAreaChartProps {
  series7: DailySeriesPoint[];
  series30: DailySeriesPoint[];
}

export function DashboardAreaChart({ series7, series30 }: DashboardAreaChartProps) {
  const [range, setRange] = useState<"7" | "30">("7");
  const [hoverIdx, setHoverIdx] = useState<number | null>(null);

  const data = range === "7" ? series7 : series30;
  const maxVal = Math.max(1, ...data.map((d) => d.revenue));
  const peakIdx = data.reduce(
    (best, cur, idx) => (cur.revenue > (data[best]?.revenue ?? 0) ? idx : best),
    0
  );

  const width = 680;
  const height = 210;
  const padX = 16;
  const padTop = 20;
  const padBottom = 26;
  const plotW = width - padX * 2;
  const plotH = height - padTop - padBottom;

  const points = data.map((d, i) => {
    const x = data.length === 1 ? width / 2 : padX + (i / (data.length - 1)) * plotW;
    const y = padTop + plotH - (d.revenue / maxVal) * plotH;
    return { x, y, ...d };
  });

  const linePath = points
    .map((p, i) => `${i === 0 ? "M" : "L"} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`)
    .join(" ");
  const areaPath =
    points.length > 0
      ? `${linePath} L ${points[points.length - 1].x.toFixed(1)} ${(padTop + plotH).toFixed(1)} L ${points[0].x.toFixed(1)} ${(padTop + plotH).toFixed(1)} Z`
      : "";

  const activePoint = hoverIdx !== null ? points[hoverIdx] : points[peakIdx];

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="space-y-0.5">
          {activePoint ? (
            <p className="text-xs text-slate-500">
              {hoverIdx !== null ? "Hari dipilih" : "Hari puncak"}:{" "}
              <strong className="text-slate-900">{activePoint.label}</strong> ·{" "}
              <span className="tabular-nums font-semibold text-emerald-500">
                {formatIDR(activePoint.revenue)}
              </span>
            </p>
          ) : (
            <p className="text-xs text-slate-500">Tren penjualan harian</p>
          )}
        </div>

        <div className="inline-flex rounded-xl border border-slate-200 bg-slate-50 p-1 text-xs">
          <button
            type="button"
            onClick={() => {
              setRange("7");
              setHoverIdx(null);
            }}
            className={`rounded-lg px-3 py-1 font-semibold transition cursor-pointer ${
              range === "7"
                ? "bg-emerald-500 text-emerald-950 shadow-xs"
                : "text-slate-600 hover:text-slate-900"
            }`}
          >
            7 Hari
          </button>
          <button
            type="button"
            onClick={() => {
              setRange("30");
              setHoverIdx(null);
            }}
            className={`rounded-lg px-3 py-1 font-semibold transition cursor-pointer ${
              range === "30"
                ? "bg-emerald-500 text-emerald-950 shadow-xs"
                : "text-slate-600 hover:text-slate-900"
            }`}
          >
            30 Hari
          </button>
        </div>
      </div>

      <div className="w-full overflow-x-auto">
        <svg
          viewBox={`0 0 ${width} ${height}`}
          className="w-full h-52 min-w-[300px]"
          role="img"
          aria-label="Grafik tren penjualan"
          onMouseLeave={() => setHoverIdx(null)}
        >
          <defs>
            <linearGradient id="uposAreaGrad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#10B981" stopOpacity="0.45" />
              <stop offset="100%" stopColor="#10B981" stopOpacity="0.02" />
            </linearGradient>
          </defs>

          {/* Horizontal guides */}
          {[0, 0.5, 1].map((pct) => {
            const y = padTop + plotH * (1 - pct);
            return (
              <line
                key={pct}
                x1={padX}
                y1={y}
                x2={width - padX}
                y2={y}
                stroke="currentColor"
                strokeOpacity="0.09"
                strokeDasharray="4 4"
              />
            );
          })}

          {areaPath && <path d={areaPath} fill="url(#uposAreaGrad)" />}
          {linePath && (
            <path
              d={linePath}
              fill="none"
              stroke="#34D399"
              strokeWidth="2.5"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          )}

          {points.map((p, idx) => {
            const isPeak = idx === peakIdx && p.revenue > 0;
            const isHovered = idx === hoverIdx;
            const showLabel =
              range === "7" || idx === 0 || idx === points.length - 1 || idx % 6 === 0;
            return (
              <g key={p.date}>
                <rect
                  x={p.x - plotW / (points.length * 2)}
                  y={padTop}
                  width={plotW / points.length}
                  height={plotH}
                  fill="transparent"
                  onMouseEnter={() => setHoverIdx(idx)}
                  className="cursor-pointer"
                />
                {(isPeak || isHovered) && (
                  <circle
                    cx={p.x}
                    cy={p.y}
                    r={isHovered ? 6 : 5}
                    fill={isPeak ? "#F59E0B" : "#34D399"}
                    stroke="#04120D"
                    strokeWidth="2"
                  />
                )}
                {showLabel && (
                  <text
                    x={p.x}
                    y={height - 6}
                    textAnchor="middle"
                    fontSize="10"
                    fill="currentColor"
                    fillOpacity="0.55"
                  >
                    {p.label.split(" ")[0]}
                  </text>
                )}
              </g>
            );
          })}
        </svg>
      </div>

      <div className="flex flex-wrap items-center gap-4 text-xs text-slate-500">
        <span className="flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-full bg-emerald-400" />
          Pendapatan Harian
        </span>
        <span className="flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-full bg-amber-400" />
          Hari Puncak
        </span>
      </div>
    </div>
  );
}
