"use client";

import { useEffect, useState } from "react";

interface LandingCurrentYearProps {
  buildYear: number;
}

/**
 * Menampilkan tahun berjalan di browser meskipun HTML statis dibekukan saat build.
 */
export function LandingCurrentYear({ buildYear }: LandingCurrentYearProps) {
  const [year, setYear] = useState<number>(buildYear);

  useEffect(() => {
    const currentYear = new Date().getFullYear();
    if (currentYear === buildYear) return;
    const id = window.requestAnimationFrame(() => setYear(currentYear));
    return () => window.cancelAnimationFrame(id);
  }, [buildYear]);

  return <span>{year}</span>;
}
