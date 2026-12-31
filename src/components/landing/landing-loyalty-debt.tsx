"use client";

import { useState } from "react";
import { RotateCcw, Stamp } from "lucide-react";
import { formatRupiahInt } from "@/lib/landing-receipt-data";
import { useMotionCapabilities } from "@/lib/landing-motion";

const MAX_STAMPS = 5;
const INITIAL_DEBT = 45_000;

export function LandingLoyaltyDebt() {
  const [stamps, setStamps] = useState(2);
  const [debtPaid, setDebtPaid] = useState(false);
  const motion = useMotionCapabilities();

  const remainingDebt = debtPaid ? 0 : INITIAL_DEBT;

  return (
    <section
      id="pelanggan"
      className="lp-anchor mx-auto max-w-6xl px-4 py-20 sm:px-6 sm:py-24 lg:px-8"
    >
      <div className="max-w-2xl space-y-3">
        <h2 className="lp-section-title text-[#142033]">
          Poin pelanggan dan buku bon dalam satu tempat
        </h2>
        <p className="text-[16px] leading-relaxed text-[#475569]">
          Simpan riwayat belanja pelanggan tetap, aktifkan poin loyalitas di Pengaturan, dan catat cicilan piutang lengkap dengan pengingat WhatsApp.
        </p>
      </div>

      <div className="mt-10 grid gap-6 lg:grid-cols-2">
        {/* Loyalty Stamp Card */}
        <div className="flex flex-col justify-between rounded-[10px] border border-[#142033]/14 bg-white p-6">
          <div>
            <div className="flex items-start justify-between gap-3">
              <div>
                <span className="mb-2 inline-flex items-center rounded-[4px] border border-[#142033]/16 bg-[#F2F6F4] px-2 py-0.5 text-[12px] font-medium text-[#142033]">
                  Data simulasi
                </span>
                <h3 className="text-[18px] font-semibold text-[#142033]">
                  Cap poin loyalitas
                </h3>
                <p className="mt-1 text-[13px] text-[#475569]">
                  Bawaan 1 poin tiap Rp10.000 (nilai tukar Rp100 per poin, bisa diaktifkan di Pengaturan).
                </p>
              </div>
              <button
                type="button"
                aria-label="Ulang simulasi poin"
                onClick={() => setStamps(0)}
                className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-[6px] text-[#475569] hover:text-[#142033] cursor-pointer"
              >
                <RotateCcw className="h-4 w-4 stroke-[1.75]" aria-hidden="true" />
              </button>
            </div>

            <div className="mt-6 grid grid-cols-5 gap-2 sm:gap-3" aria-label={`${stamps} dari ${MAX_STAMPS} stempel terisi`}>
              {Array.from({ length: MAX_STAMPS }).map((_, idx) => {
                const filled = idx < stamps;
                return (
                  <div
                    key={idx}
                    className={`flex aspect-square items-center justify-center rounded-full border-2 text-[13px] font-semibold transition-colors ${
                      filled
                        ? `border-[#047857] bg-[#E6F4EF] text-[#047857] ${
                            !motion.reduced ? "lp-stamp-drop" : ""
                          }`
                        : "border-dashed border-[#142033]/22 text-[#475569]"
                    }`}
                  >
                    {filled ? (
                      <Stamp className="h-5 w-5 stroke-[1.75]" aria-hidden="true" />
                    ) : (
                      <span>{idx + 1}</span>
                    )}
                  </div>
                );
              })}
            </div>
          </div>

          <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-[#142033]/12 pt-4">
            <span className="text-[13px] font-semibold text-[#142033] tabular-nums">
              {stamps} poin ({formatRupiahInt(stamps * 100)})
            </span>
            <button
              type="button"
              disabled={stamps >= MAX_STAMPS}
              onClick={() => setStamps((s) => Math.min(MAX_STAMPS, s + 1))}
              className="lp-cta-primary cursor-pointer"
            >
              {stamps >= MAX_STAMPS ? "Kartu penuh" : "Tambah transaksi Rp10.000"}
            </button>
          </div>
        </div>

        {/* Debt / Piutang Stamp Card */}
        <div className="relative flex flex-col justify-between overflow-hidden rounded-[10px] border border-[#142033]/14 bg-white p-6">
          <div>
            <div className="flex items-start justify-between gap-3">
              <div>
                <span className="mb-2 inline-flex items-center rounded-[4px] border border-[#142033]/16 bg-[#F2F6F4] px-2 py-0.5 text-[12px] font-medium text-[#142033]">
                  Data simulasi
                </span>
                <h3 className="text-[18px] font-semibold text-[#142033]">
                  Buku bon dan piutang
                </h3>
                <p className="mt-1 text-[13px] text-[#475569]">
                  Setiap pembayaran mengurangi sisa tagihan dan tercatat di riwayat pelanggan.
                </p>
              </div>
              <button
                type="button"
                aria-label="Ulang simulasi piutang"
                onClick={() => setDebtPaid(false)}
                className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-[6px] text-[#475569] hover:text-[#142033] cursor-pointer"
              >
                <RotateCcw className="h-4 w-4 stroke-[1.75]" aria-hidden="true" />
              </button>
            </div>

            <div className="relative mt-6 rounded-[8px] border border-dashed border-[#142033]/24 bg-[#F2F6F4] p-5">
              <p className="text-[13px] text-[#475569]">Sisa piutang pelanggan</p>
              <p
                className={`mt-1 text-[28px] font-bold tabular-nums ${
                  remainingDebt > 0 ? "text-[#9A4D06]" : "text-[#047857]"
                }`}
              >
                {formatRupiahInt(remainingDebt)}
              </p>

              {debtPaid && (
                <div
                  role="status"
                  className={`pointer-events-none absolute top-3 right-3 rounded-[4px] border-2 border-[#047857] bg-white px-3 py-1 text-[14px] font-extrabold tracking-wide text-[#047857] ${
                    !motion.reduced ? "lp-stamp-drop" : "-rotate-3"
                  }`}
                >
                  LUNAS
                </div>
              )}
            </div>
          </div>

          <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-[#142033]/12 pt-4">
            <span className="text-[13px] text-[#475569]">
              {debtPaid ? "Tagihan sudah dilunasi" : "Belum dibayar"}
            </span>
            <button
              type="button"
              disabled={debtPaid}
              onClick={() => setDebtPaid(true)}
              className="lp-cta-primary cursor-pointer"
            >
              {debtPaid ? "Sudah lunas" : "Catat bayar Rp45.000"}
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}
