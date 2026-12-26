"use client";

import { useState, useSyncExternalStore } from "react";
import { Calculator, Clock, Printer } from "lucide-react";
import { formatDateTimeID, formatIDR } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { useFeedback } from "@/components/ui/feedback-provider";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

interface ActiveShift {
  openedAt: string;
  openingCash: number;
  cashierName: string;
}

interface ClosedShiftRecord extends ActiveShift {
  closedAt: string;
  expectedCash: number;
  countedCash: number;
  difference: number;
  cashSales: number;
  nonCashSales: number;
  salesCount: number;
}

interface ShiftManagerProps {
  businessId: string;
  businessName: string;
  businessTimezone: string;
  cashierName: string;
  todayCashSales: number;
  todayNonCashSales: number;
  todaySalesCount: number;
}

function readStorage<T>(key: string, fallback: T): T {
  if (typeof window === "undefined") return fallback;
  try {
    const raw = window.localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

export function ShiftManager({
  businessId,
  businessName,
  businessTimezone,
  cashierName,
  todayCashSales,
  todayNonCashSales,
  todaySalesCount,
}: ShiftManagerProps) {
  const { toast } = useFeedback();
  const activeKey = `upos_shift_active_${businessId}`;
  const historyKey = `upos_shift_history_${businessId}`;

  const mounted = useSyncExternalStore(
    () => () => undefined,
    () => true,
    () => false
  );

  const [activeShift, setActiveShift] = useState<ActiveShift | null>(() =>
    readStorage<ActiveShift | null>(activeKey, null)
  );
  const [history, setHistory] = useState<ClosedShiftRecord[]>(() =>
    readStorage<ClosedShiftRecord[]>(historyKey, [])
  );
  const [openingInput, setOpeningInput] = useState("200000");
  const [countedInput, setCountedInput] = useState("");

  if (!mounted) {
    return <div className="h-64 rounded-2xl skeleton" />;
  }

  const expectedCash = activeShift ? activeShift.openingCash + todayCashSales : 0;
  const countedCash = Number(countedInput) || 0;
  const diff = countedCash - expectedCash;

  function handleOpenShift(e: React.FormEvent) {
    e.preventDefault();
    const openingCash = Math.max(0, Number(openingInput) || 0);
    const next: ActiveShift = {
      openedAt: new Date().toISOString(),
      openingCash,
      cashierName,
    };
    setActiveShift(next);
    window.localStorage.setItem(activeKey, JSON.stringify(next));
    toast.success(`Shift dibuka dengan modal awal ${formatIDR(openingCash)}.`);
  }

  function handleCloseShift(e: React.FormEvent) {
    e.preventDefault();
    if (!activeShift) return;
    if (countedInput === "") {
      toast.error("Masukkan hasil hitung uang fisik di laci kasir.");
      return;
    }
    const record: ClosedShiftRecord = {
      ...activeShift,
      closedAt: new Date().toISOString(),
      expectedCash,
      countedCash,
      difference: diff,
      cashSales: todayCashSales,
      nonCashSales: todayNonCashSales,
      salesCount: todaySalesCount,
    };
    const nextHistory = [record, ...history].slice(0, 30);
    setHistory(nextHistory);
    setActiveShift(null);
    setCountedInput("");
    window.localStorage.removeItem(activeKey);
    window.localStorage.setItem(historyKey, JSON.stringify(nextHistory));
    toast.success("Shift berhasil ditutup dan tersimpan di riwayat.");
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="flex items-center gap-2 text-2xl font-bold tracking-tight text-slate-900">
            <Calculator className="h-6 w-6 text-emerald-500" />
            Shift Kasir & Tutup Kas
          </h1>
          <p className="text-sm text-slate-600">
            Catat modal awal laci, pantau uang tunai hari ini, dan cek selisih saat tutup toko di {businessName}.
          </p>
        </div>
        <Button type="button" variant="outline" onClick={() => window.print()} className="print:hidden">
          <Printer className="h-4 w-4" />
          Cetak Rekap
        </Button>
      </div>

      {/* Today live summary */}
      <div className="grid gap-4 sm:grid-cols-3">
        <Card>
          <CardHeader className="pb-2">
            <CardDescription>Penjualan Tunai Hari Ini</CardDescription>
            <CardTitle className="text-xl font-extrabold text-emerald-700 tabular-nums">
              {formatIDR(todayCashSales)}
            </CardTitle>
          </CardHeader>
          <CardContent className="text-xs text-slate-500">Masuk ke laci kasir</CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardDescription>Non-Tunai (QRIS/Transfer/Debit)</CardDescription>
            <CardTitle className="text-xl font-extrabold text-slate-900 tabular-nums">
              {formatIDR(todayNonCashSales)}
            </CardTitle>
          </CardHeader>
          <CardContent className="text-xs text-slate-500">Masuk langsung ke rekening</CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardDescription>Total Transaksi Hari Ini</CardDescription>
            <CardTitle className="text-xl font-extrabold text-slate-900 tabular-nums">
              {todaySalesCount} struk
            </CardTitle>
          </CardHeader>
          <CardContent className="text-xs text-slate-500">Transaksi status selesai</CardContent>
        </Card>
      </div>

      {!activeShift ? (
        <Card className="border-emerald-200 print:hidden">
          <CardHeader>
            <CardTitle>Buka Shift Baru</CardTitle>
            <CardDescription>Masukkan uang modal awal yang ada di laci kasir.</CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleOpenShift} className="flex flex-col gap-3 sm:flex-row sm:items-end">
              <div className="flex-1 space-y-1.5">
                <Label htmlFor="opening-cash">Modal Awal Kas (Rp)</Label>
                <Input
                  id="opening-cash"
                  type="number"
                  min={0}
                  required
                  value={openingInput}
                  onChange={(e) => setOpeningInput(e.target.value)}
                />
              </div>
              <Button type="submit">
                <Clock className="h-4 w-4" />
                Buka Shift Kasir
              </Button>
            </form>
          </CardContent>
        </Card>
      ) : (
        <Card className="border-emerald-300">
          <CardHeader>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <CardTitle>Shift Sedang Berjalan</CardTitle>
                <CardDescription>
                  Dibuka oleh <strong>{activeShift.cashierName}</strong> pada{" "}
                  {formatDateTimeID(activeShift.openedAt, businessTimezone)}
                </CardDescription>
              </div>
              <Badge variant="default">AKTIF</Badge>
            </div>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid gap-3 rounded-xl border border-slate-200 bg-slate-50 p-4 text-sm sm:grid-cols-3">
              <div>
                <p className="text-xs text-slate-500">Modal Awal</p>
                <p className="font-bold tabular-nums">{formatIDR(activeShift.openingCash)}</p>
              </div>
              <div>
                <p className="text-xs text-slate-500">Tunai Masuk</p>
                <p className="font-bold text-emerald-700 tabular-nums">+{formatIDR(todayCashSales)}</p>
              </div>
              <div>
                <p className="text-xs text-slate-500">Seharusnya Ada di Laci</p>
                <p className="text-lg font-extrabold text-slate-900 tabular-nums">{formatIDR(expectedCash)}</p>
              </div>
            </div>

            <form onSubmit={handleCloseShift} className="space-y-4 print:hidden">
              <div className="grid gap-3 sm:grid-cols-2 sm:items-end">
                <div className="space-y-1.5">
                  <Label htmlFor="counted-cash">Uang Fisik Dihitung di Laci (Rp) *</Label>
                  <Input
                    id="counted-cash"
                    type="number"
                    min={0}
                    required
                    placeholder={String(expectedCash)}
                    value={countedInput}
                    onChange={(e) => setCountedInput(e.target.value)}
                  />
                </div>
                {countedInput !== "" && (
                  <div
                    className={`rounded-xl border px-4 py-2.5 text-sm font-bold tabular-nums ${
                      diff === 0
                        ? "border-emerald-200 bg-emerald-50 text-emerald-800"
                        : diff > 0
                        ? "border-sky-200 bg-sky-50 text-sky-800"
                        : "border-rose-200 bg-rose-50 text-rose-700"
                    }`}
                  >
                    Selisih: {diff > 0 ? "+" : ""}
                    {formatIDR(diff)} ({diff === 0 ? "Pas" : diff > 0 ? "Lebih" : "Kurang"})
                  </div>
                )}
              </div>
              <Button type="submit" variant="destructive">
                Tutup Shift & Simpan Rekap
              </Button>
            </form>
          </CardContent>
        </Card>
      )}

      <Card>
        <CardHeader>
          <CardTitle>Riwayat Tutup Kas</CardTitle>
          <CardDescription>30 penutupan shift terakhir</CardDescription>
        </CardHeader>
        <CardContent>
          {history.length === 0 ? (
            <p className="py-6 text-center text-sm text-slate-500">
              Belum ada riwayat tutup shift.
            </p>
          ) : (
            <div className="space-y-2.5">
              {history.map((h, i) => (
                <div
                  key={`${h.closedAt}-${i}`}
                  className="flex flex-col gap-2 rounded-xl border border-slate-100 bg-slate-50 p-3.5 text-xs sm:flex-row sm:items-center sm:justify-between"
                >
                  <div>
                    <p className="font-semibold text-slate-900">
                      {h.cashierName} · {formatDateTimeID(h.closedAt, businessTimezone)}
                    </p>
                    <p className="text-slate-500 tabular-nums">
                      Modal {formatIDR(h.openingCash)} · Tunai {formatIDR(h.cashSales)} · Fisik {formatIDR(h.countedCash)}
                    </p>
                  </div>
                  <Badge variant={h.difference === 0 ? "default" : h.difference > 0 ? "info" : "destructive"}>
                    Selisih {h.difference > 0 ? "+" : ""}
                    {formatIDR(h.difference)}
                  </Badge>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
