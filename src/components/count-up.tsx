"use client";

import { useEffect, useState } from "react";
import { formatIDR, formatNumberID } from "@/lib/utils";

interface CountUpProps {
  value: number;
  currency?: boolean;
  decimals?: number;
  suffix?: string;
  durationMs?: number;
  className?: string;
}

export function CountUp({
  value,
  currency = false,
  decimals = 0,
  suffix = "",
  durationMs = 550,
  className = "",
}: CountUpProps) {
  const [display, setDisplay] = useState(value);

  useEffect(() => {
    const prefersReduced =
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (prefersReduced || !Number.isFinite(value)) {
      return;
    }

    const start = performance.now();
    let raf = 0;

    const tick = (now: number) => {
      const elapsed = now - start;
      const t = Math.min(1, elapsed / durationMs);
      const eased = 1 - Math.pow(1 - t, 3);
      setDisplay(value * eased);
      if (t < 1) {
        raf = requestAnimationFrame(tick);
      } else {
        setDisplay(value);
      }
    };

    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [value, durationMs]);

  const text = currency
    ? formatIDR(Math.round(display))
    : decimals > 0
    ? `${display.toFixed(decimals)}${suffix}`
    : `${formatNumberID(Math.round(display))}${suffix}`;

  return <span className={`tabular-nums ${className}`}>{text}</span>;
}
