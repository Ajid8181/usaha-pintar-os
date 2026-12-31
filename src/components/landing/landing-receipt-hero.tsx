"use client";

import { useEffect, useRef, useState } from "react";
import { AlertTriangle, RotateCcw } from "lucide-react";
import {
  BUSINESS_PRESETS,
  BUSINESS_PRESET_ORDER,
  LANDING_COPY_LIMITS,
  addMenuItemToReceipt,
  computeNetProfit,
  createInitialReceiptState,
  formatReceiptCode,
  formatReceiptDateID,
  formatRupiahInt,
  getLowStockAlerts,
  resetReceiptState,
  switchBusinessPreset,
  type BusinessPresetId,
  type ReceiptState,
} from "@/lib/landing-receipt-data";
import { MOTION_EASE, useMotionCapabilities } from "@/lib/landing-motion";

export function LandingReceiptHero() {
  const [state, setState] = useState<ReceiptState>(() =>
    createInitialReceiptState("coffee")
  );
  const netProfit = computeNetProfit(
    state.sales,
    state.cogs,
    state.operatingCost
  );

  // Visual rolling number state (aria-hidden; final figure announced via aria-live)
  const [displayProfit, setDisplayProfit] = useState<number>(netProfit);
  const prevProfitRef = useRef<number>(netProfit);
  const [shakeTick, setShakeTick] = useState(0);

  const stageRef = useRef<HTMLDivElement | null>(null);
  const cardRef = useRef<HTMLDivElement | null>(null);
  const receiptBodyRef = useRef<HTMLDivElement | null>(null);
  const lastAddedRef = useRef<HTMLLIElement | null>(null);
  const motion = useMotionCapabilities();

  const preset = BUSINESS_PRESETS[state.presetId];
  const alerts = getLowStockAlerts(state);

  // Tanggal dan tahun kode struk diisi di browser agar tidak beku di tanggal build statis.
  const [receiptClock, setReceiptClock] = useState<{ year: number | null; dateLabel: string }>({
    year: null,
    dateLabel: "",
  });

  useEffect(() => {
    const now = new Date();
    const id = window.requestAnimationFrame(() => {
      setReceiptClock({
        year: now.getFullYear(),
        dateLabel: formatReceiptDateID(now),
      });
    });
    return () => window.cancelAnimationFrame(id);
  }, []);

  // Initial thermal receipt print-in animation (<= 1.2s, never hides headline/buttons)
  useEffect(() => {
    const el = receiptBodyRef.current;
    if (!el || motion.reduced) return;

    let cancelled = false;
    void (async () => {
      const { gsap } = await import("gsap");
      if (cancelled || !receiptBodyRef.current) return;
      const duration = window.innerWidth < 1024 ? 0.8 : 1.15;
      gsap.fromTo(
        receiptBodyRef.current,
        { clipPath: "inset(0% 0% 82% 0%)", y: -8 },
        {
          clipPath: "inset(0% 0% 0% 0%)",
          y: 0,
          duration,
          ease: MOTION_EASE,
          clearProps: "clipPath,transform",
        }
      );
    })();

    return () => {
      cancelled = true;
    };
  }, [motion.reduced]);

  // Roll displayed net profit when state changes
  useEffect(() => {
    const fromVal = prevProfitRef.current;
    const toVal = netProfit;
    prevProfitRef.current = toVal;

    if (fromVal === toVal) return;

    if (motion.reduced) {
      const id = window.requestAnimationFrame(() => setDisplayProfit(toVal));
      return () => window.cancelAnimationFrame(id);
    }

    const start = performance.now();
    const dur = 320;
    let rafId = 0;

    const tick = (now: number) => {
      const t = Math.min(1, (now - start) / dur);
      const eased = 1 - Math.pow(1 - t, 3);
      setDisplayProfit(Math.round(fromVal + (toVal - fromVal) * eased));
      if (t < 1) {
        rafId = window.requestAnimationFrame(tick);
      }
    };

    rafId = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(rafId);
  }, [netProfit, motion.reduced]);

  // Subtle print-in on newly added item line
  useEffect(() => {
    if (!state.lastAddedMenuId || !lastAddedRef.current || motion.reduced) return;
    const el = lastAddedRef.current;
    el.animate(
      [
        { opacity: 0.4, transform: "translateY(-6px)" },
        { opacity: 1, transform: "translateY(0px)" },
      ],
      { duration: 220, easing: "cubic-bezier(0.22, 1, 0.36, 1)" }
    );
  }, [state.tapCount, state.lastAddedMenuId, motion.reduced]);

  function handlePointerMove(e: React.PointerEvent<HTMLDivElement>) {
    if (!motion.allowTilt || !cardRef.current) return;
    const rect = cardRef.current.getBoundingClientRect();
    const px = (e.clientX - rect.left) / rect.width - 0.5;
    const py = (e.clientY - rect.top) / rect.height - 0.5;
    cardRef.current.style.setProperty("--lp-ry", `${(px * 6).toFixed(2)}deg`);
    cardRef.current.style.setProperty("--lp-rx", `${(-py * 5).toFixed(2)}deg`);
  }

  function handlePointerLeave() {
    if (!cardRef.current) return;
    cardRef.current.style.setProperty("--lp-rx", "0deg");
    cardRef.current.style.setProperty("--lp-ry", "0deg");
  }

  function handleSwitchPreset(nextId: BusinessPresetId) {
    setState(switchBusinessPreset(nextId));
  }

  function handleAddMenu(menuId: string) {
    setState((prev) => {
      const next = addMenuItemToReceipt(prev, menuId);
      if (next.lastAlertId && next.lastAlertId !== prev.lastAlertId) {
        setShakeTick((t) => t + 1);
      } else if (next.lastError && next.lastError !== prev.lastError) {
        setShakeTick((t) => t + 1);
      }
      return next;
    });
  }

  function handleReset() {
    setState((prev) => resetReceiptState(prev.presetId));
  }

  const visibleLines = state.lines.slice(-LANDING_COPY_LIMITS.maxReceiptLinesVisible);

  return (
    <div
      ref={stageRef}
      onPointerMove={handlePointerMove}
      onPointerLeave={handlePointerLeave}
      className="lp-tilt-stage mx-auto w-full max-w-[400px]"
    >
      <div
        ref={cardRef}
        className="lp-tilt-card w-full"
      >
        {/* Top strip: Simulation notice + Business type selector */}
        <div className="mb-3 flex flex-col gap-2">
          <div className="flex items-center justify-between gap-2 text-[12px]">
            <span className="inline-flex items-center rounded-[4px] border border-[#142033]/16 bg-white px-2 py-0.5 font-medium text-[#142033]">
              {LANDING_COPY_LIMITS.simulatorNotice}
            </span>
            <button
              type="button"
              onClick={handleReset}
              className="inline-flex min-h-[36px] items-center gap-1.5 rounded-[6px] px-2 text-[12px] font-medium text-[#475569] transition-colors hover:text-[#142033] cursor-pointer"
            >
              <RotateCcw className="h-3.5 w-3.5 stroke-[1.75]" aria-hidden="true" />
              {LANDING_COPY_LIMITS.resetLabel}
            </button>
          </div>

          <div
            role="tablist"
            aria-label="Pilih jenis usaha simulasi"
            className="grid grid-cols-3 gap-1 rounded-[8px] border border-[#142033]/14 bg-white p-1"
          >
            {BUSINESS_PRESET_ORDER.map((id) => {
              const p = BUSINESS_PRESETS[id];
              const active = state.presetId === id;
              return (
                <button
                  key={id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => handleSwitchPreset(id)}
                  className={`min-h-[40px] rounded-[6px] px-2 text-[13px] font-semibold transition-colors cursor-pointer ${
                    active
                      ? "bg-[#142033] text-white"
                      : "text-[#475569] hover:bg-[#F2F6F4] hover:text-[#142033]"
                  }`}
                >
                  {p.tabLabel}
                </button>
              );
            })}
          </div>
        </div>

        {/* Thermal 58mm Receipt Paper */}
        <div
          ref={receiptBodyRef}
          className="lp-receipt-paper lp-tear-bottom rounded-t-[4px] border border-b-0 border-[#142033]/14 px-5 pt-5 pb-6"
        >
          <div className="lp-receipt-mono text-[12px] leading-relaxed text-[#142033]">
            {/* Receipt Header */}
            <div className="pb-3 text-center">
              <p className="text-[14px] font-semibold tracking-tight text-[#142033]">
                {preset.receiptTitle}
              </p>
              <p className="text-[12px] text-[#475569]">
                {receiptClock.year
                  ? `${formatReceiptCode(receiptClock.year, preset.receiptSeq)} · ${receiptClock.dateLabel}`
                  : `SIM-${preset.receiptSeq}`}
              </p>
            </div>

            <div className="lp-receipt-dashed py-3 space-y-1.5">
              <div className="flex items-baseline justify-between gap-2">
                <span className="text-[#475569]">Penjualan</span>
                <span className="font-medium text-[#142033]">
                  {formatRupiahInt(state.sales)}
                </span>
              </div>
              <div className="flex items-baseline justify-between gap-2">
                <span className="text-[#475569]">Modal bahan (HPP)</span>
                <span className="font-medium text-[#142033]">
                  -{formatRupiahInt(state.cogs)}
                </span>
              </div>
              <div className="flex items-baseline justify-between gap-2">
                <span className="text-[#475569]">Biaya operasional</span>
                <span className="font-medium text-[#142033]">
                  -{formatRupiahInt(state.operatingCost)}
                </span>
              </div>
            </div>

            {/* Net Profit Line */}
            <div className="lp-receipt-dashed py-3">
              <div className="flex items-baseline justify-between gap-2">
                <span className="font-semibold text-[#142033]">
                  {netProfit >= 0 ? "Untung bersih" : "Rugi"}
                </span>
                <span
                  aria-hidden="true"
                  className={`text-[18px] font-semibold ${
                    netProfit >= 0 ? "text-[#047857]" : "text-[#B42318]"
                  }`}
                >
                  {formatRupiahInt(displayProfit)}
                </span>
                <span className="sr-only" aria-live="polite">
                  {netProfit >= 0
                    ? `Untung bersih ${formatRupiahInt(netProfit)}`
                    : `Rugi ${formatRupiahInt(netProfit)}`}
                </span>
              </div>
            </div>

            {/* Added Items Feed */}
            {visibleLines.length > 0 && (
              <div className="lp-receipt-dashed py-3">
                <p className="mb-1.5 text-[11px] text-[#475569]">
                  Tambahan dari ketukan menu
                </p>
                <ul className="space-y-1">
                  {visibleLines.map((line, idx) => {
                    const isLast = idx === visibleLines.length - 1;
                    return (
                      <li
                        key={line.id}
                        ref={isLast ? lastAddedRef : undefined}
                        className="flex items-baseline justify-between gap-2 text-[12px]"
                      >
                        <span className="truncate text-[#142033]">
                          {line.qty}× {line.name}
                        </span>
                        <span className="shrink-0 font-medium text-[#047857]">
                          +{formatRupiahInt(line.price * line.qty)}
                        </span>
                      </li>
                    );
                  })}
                </ul>
              </div>
            )}

            {/* Recipe Stock Meters */}
            <div className="lp-receipt-dashed pt-3 space-y-2.5">
              {preset.ingredients.map((ing) => {
                const remaining = state.stock[ing.id] ?? 0;
                const pct = Math.min(1, Math.max(0, remaining / Math.max(1, ing.initial)));
                const isLow = remaining <= ing.minThreshold;
                return (
                  <div key={ing.id} className="space-y-1">
                    <div className="flex items-baseline justify-between gap-2 text-[12px]">
                      <span className={isLow ? "font-semibold text-[#9A4D06]" : "text-[#475569]"}>
                        Stok {ing.label.toLowerCase()}
                      </span>
                      <span className={isLow ? "font-semibold text-[#9A4D06]" : "text-[#142033]"}>
                        {remaining}/{ing.initial} {ing.unit}
                      </span>
                    </div>
                    <div className="h-2 w-full overflow-hidden rounded-[2px] bg-[#142033]/10">
                      <div
                        className={`h-full origin-left transition-transform duration-300 ease-out ${
                          isLow ? "bg-[#9A4D06]" : "bg-[#059669]"
                        }`}
                        style={{ transform: `scaleX(${pct})` }}
                      />
                    </div>
                  </div>
                );
              })}

              {(alerts.length > 0 || state.lastError) && (
                <div
                  key={`alert-${shakeTick}`}
                  role="alert"
                  className={`flex items-start gap-2 rounded-[6px] border border-[#9A4D06]/30 bg-[#FEF3E7] px-3 py-2 text-[12px] font-medium text-[#9A4D06] ${
                    !motion.reduced && shakeTick > 0 ? "lp-shake-once" : ""
                  }`}
                >
                  <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 stroke-[1.75]" aria-hidden="true" />
                  <span>
                    {state.lastError
                      ? state.lastError
                      : alerts
                          .map(
                            (a) =>
                              `Stok ${a.label.toLowerCase()} menipis, sisa ${a.remaining} ${a.unit}`
                          )
                          .join(". ")}
                  </span>
                </div>
              )}
            </div>
          </div>

          {/* Interactive Menu Tap Buttons */}
          <div className="mt-4 pt-3 lp-receipt-dashed">
            <p className="mb-2 text-[12px] font-medium text-[#475569]">
              Ketuk menu untuk menambah ke struk
            </p>
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-3 sm:gap-2">
              {preset.menu.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleAddMenu(item.id)}
                  className="flex min-h-[52px] flex-row items-center justify-between gap-2 rounded-[6px] border border-[#142033]/18 bg-[#F2F6F4] px-3 py-2 text-left transition-colors hover:border-[#047857] hover:bg-white active:scale-[0.98] sm:min-h-[82px] sm:flex-col sm:items-start sm:justify-between sm:px-2.5 cursor-pointer"
                >
                  <span className="text-[12px] font-semibold leading-tight text-[#142033]">
                    {item.name}
                  </span>
                  <span className="lp-receipt-mono mt-0 shrink-0 text-right text-[11px] font-medium text-[#047857] sm:mt-1 sm:text-left">
                    {formatRupiahInt(item.price)}
                    <span className="block text-[10px] font-normal text-[#475569]">
                      HPP {formatRupiahInt(item.cost)}
                    </span>
                  </span>
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
