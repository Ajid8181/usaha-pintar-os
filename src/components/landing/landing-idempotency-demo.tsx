"use client";

import { useState } from "react";
import { Check, RotateCcw } from "lucide-react";
import { formatRupiahInt } from "@/lib/landing-receipt-data";

interface TapAttempt {
  num: number;
  status: "recorded" | "deduplicated";
}

const DEMO_AMOUNT = 36_000;

export function LandingIdempotencyDemo() {
  const [attempts, setAttempts] = useState<TapAttempt[]>([]);
  const recordedCount = attempts.length > 0 ? 1 : 0;

  function handlePayTap() {
    setAttempts((prev) => {
      const nextNum = prev.length + 1;
      const status: TapAttempt["status"] =
        prev.length === 0 ? "recorded" : "deduplicated";
      return [...prev, { num: nextNum, status }].slice(-4);
    });
  }

  function handleReset() {
    setAttempts([]);
  }

  return (
    <section
      id="aman"
      className="lp-anchor mx-auto max-w-6xl px-4 py-20 sm:px-6 sm:py-24 lg:px-8"
    >
      <div className="grid gap-10 lg:grid-cols-12 lg:items-center">
        <div className="space-y-4 lg:col-span-5">
          <h2 className="lp-section-title text-[#142033]">
            Tetap satu transaksi saat sinyal putus-nyambung
          </h2>
          <p className="text-[16px] leading-relaxed text-[#475569]">
            Saat antrean ramai dan jari mengetuk tombol Bayar dua kali, aplikasi langsung mengenali kalau itu pesanan yang sama supaya penjualan dan stok produk utama tidak tercatat ganda.
          </p>
          <p className="text-[13px] text-[#475569]">
            Pengaman transaksi ganda berjalan otomatis di server untuk penjualan dan stok produk utama.
          </p>
        </div>

        <div className="rounded-[10px] border border-[#142033]/14 bg-white p-5 sm:p-7 lg:col-span-7">
          <div className="mb-5 flex flex-wrap items-center justify-between gap-3 border-b border-[#142033]/12 pb-4">
            <div className="flex flex-wrap items-center gap-2">
              <p className="text-[14px] font-semibold text-[#142033]">
                Simulasi ketuk ganda
              </p>
              <span className="inline-flex items-center rounded-[4px] border border-[#142033]/16 bg-[#F2F6F4] px-2 py-0.5 text-[12px] font-medium text-[#142033]">
                Data simulasi
              </span>
            </div>
            <button
              type="button"
              onClick={handleReset}
              className="inline-flex min-h-[44px] items-center gap-1.5 rounded-[6px] px-3 text-[13px] font-medium text-[#475569] hover:text-[#142033] cursor-pointer"
            >
              <RotateCcw className="h-4 w-4 stroke-[1.75]" aria-hidden="true" />
              Ulang
            </button>
          </div>

          <div className="grid gap-6 sm:grid-cols-2">
            <div className="space-y-4">
              <div className="rounded-[8px] bg-[#F2F6F4] p-4">
                <p className="text-[13px] text-[#475569]">2× Es kopi susu</p>
                <p className="mt-1 text-[22px] font-bold text-[#142033] tabular-nums">
                  {formatRupiahInt(DEMO_AMOUNT)}
                </p>
              </div>

              <button
                type="button"
                onClick={handlePayTap}
                className="lp-cta-primary w-full cursor-pointer"
              >
                Coba bayar
              </button>

              <p className="text-[12px] text-[#475569]">
                Coba ketuk tombol di atas dua atau tiga kali dengan cepat.
              </p>
            </div>

            <div className="space-y-3 rounded-[8px] border border-[#142033]/14 p-4">
              <div className="flex items-baseline justify-between gap-2 border-b border-dashed border-[#142033]/20 pb-3">
                <span className="text-[13px] font-semibold text-[#142033]">
                  Transaksi tercatat
                </span>
                <span className="text-[24px] font-bold text-[#047857] tabular-nums">
                  {recordedCount}
                </span>
              </div>

              <div aria-live="polite" className="min-h-[104px] space-y-2">
                {attempts.length === 0 ? (
                  <p className="text-[13px] text-[#475569]">
                    Belum ada ketukan. Ketuk Coba bayar untuk mulai.
                  </p>
                ) : (
                  attempts.map((a) => (
                    <div
                      key={a.num}
                      className={`flex items-center justify-between gap-2 rounded-[6px] px-3 py-2 text-[12px] ${
                        a.status === "recorded"
                          ? "bg-[#E6F4EF] font-semibold text-[#047857]"
                          : "bg-[#F2F6F4] text-[#475569]"
                      }`}
                    >
                      <span className="flex items-center gap-1.5">
                        {a.status === "recorded" && (
                          <Check className="h-3.5 w-3.5 stroke-[2]" aria-hidden="true" />
                        )}
                        Ketukan {a.num}
                      </span>
                      <span className="font-medium tabular-nums">
                        {a.status === "recorded" ? "Disimpan" : "Diabaikan"}
                      </span>
                    </div>
                  ))
                )}
              </div>

              <p className="text-[12px] text-[#475569]">
                {attempts.length > 1
                  ? `${attempts.length} ketukan diterima, stok produk utama tetap berkurang 1 kali.`
                  : "Satu pesanan tetap menghasilkan satu struk."}
              </p>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
