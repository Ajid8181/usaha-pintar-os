"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Download, Filter, Printer } from "lucide-react";
import { buildCsvContent } from "@/lib/csv";
import { formatIDR } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import type { ExpenseCategoryBreakdown, ProfitMetrics } from "@/lib/finance";

interface FinancialReportsViewProps {
  businessName: string;
  fromDate: string;
  toDate: string;
  metrics: ProfitMetrics;
  expenseBreakdown: ExpenseCategoryBreakdown[];
}

export function FinancialReportsView({
  businessName,
  fromDate,
  toDate,
  metrics,
  expenseBreakdown,
}: FinancialReportsViewProps) {
  const router = useRouter();
  const [from, setFrom] = useState(fromDate);
  const [to, setTo] = useState(toDate);

  function handleFilter(e: React.FormEvent) {
    e.preventDefault();
    router.push(`/reports?from=${from}&to=${to}`);
  }

  function handleExportCsv() {
    const rows = [
      ["Laporan Untung & Rugi", businessName],
      ["Periode", `${fromDate} s/d ${toDate}`],
      ["Catatan", "Estimasi perhitungan berdasarkan data yang dicatat — bukan nasihat pajak resmi."],
      [""],
      ["Pos Keuangan", "Nilai (IDR)"],
      ["Penjualan Kotor", metrics.grossRevenue],
      ["Potongan / Diskon", -metrics.totalDiscounts],
      ["Uang Masuk Bersih", metrics.netRevenue],
      ["Modal Barang Terjual", -metrics.totalCogs],
      ["Untung Kotor", metrics.grossProfit],
      ["Total Biaya Operasional", -metrics.totalExpenses],
      ["Untung Bersih", metrics.netProfit],
      [""],
      ["Rincian Biaya Operasional", "Nilai (IDR)"],
      ...expenseBreakdown.map((e) => [e.category, e.amount]),
    ];

    const csvContent = buildCsvContent(rows);
    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `laporan-keuangan-${fromDate}-${toDate}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between print:hidden">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">Laporan Keuangan</h1>
          <p className="text-sm text-slate-600">
            Ringkasan uang masuk, modal barang, biaya, dan untung bersih usaha Anda.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button variant="outline" onClick={() => window.print()}>
            <Printer className="h-4 w-4" />
            Simpan / Cetak PDF
          </Button>
          <Button variant="outline" onClick={handleExportCsv}>
            <Download className="h-4 w-4" />
            Unduh CSV
          </Button>
        </div>
      </div>

      {/* Period Filter */}
      <Card className="print:hidden">
        <CardContent className="pt-5">
          <form onSubmit={handleFilter} className="flex flex-wrap items-end gap-4">
            <div className="space-y-1.5">
              <Label htmlFor="r-from">Dari Tanggal</Label>
              <Input
                id="r-from"
                type="date"
                value={from}
                onChange={(e) => setFrom(e.target.value)}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="r-to">Sampai Tanggal</Label>
              <Input
                id="r-to"
                type="date"
                value={to}
                onChange={(e) => setTo(e.target.value)}
              />
            </div>
            <Button type="submit">
              <Filter className="h-4 w-4" />
              Tampilkan Periode
            </Button>
          </form>
        </CardContent>
      </Card>

      {/* Income Statement */}
      <Card className="print:border-0 print:shadow-none">
        <CardHeader>
          <CardTitle>Laporan Untung & Rugi — {businessName}</CardTitle>
          <CardDescription>
            Periode {fromDate} sampai {toDate} ({metrics.completedSalesCount} transaksi selesai)
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="divide-y divide-slate-100 text-sm">
            <div className="flex justify-between py-3">
              <span className="text-slate-700">Penjualan Kotor</span>
              <span className="font-medium text-slate-900">{formatIDR(metrics.grossRevenue)}</span>
            </div>
            <div className="flex justify-between py-3">
              <span className="text-slate-700">Potongan / Diskon</span>
              <span className="text-rose-600">-{formatIDR(metrics.totalDiscounts)}</span>
            </div>
            <div className="flex justify-between bg-slate-50 px-3 py-3 font-semibold">
              <span>Uang Masuk Bersih</span>
              <span>{formatIDR(metrics.netRevenue)}</span>
            </div>
            <div className="flex justify-between py-3">
              <span className="text-slate-700">Modal Barang Terjual</span>
              <span className="text-rose-600">-{formatIDR(metrics.totalCogs)}</span>
            </div>
            <div className="flex justify-between bg-emerald-50/70 px-3 py-3 font-semibold text-emerald-900">
              <span>Untung Kotor ({metrics.grossMarginPct.toFixed(1)}%)</span>
              <span>{formatIDR(metrics.grossProfit)}</span>
            </div>

            <div className="py-3">
              <p className="mb-2 font-medium text-slate-800">Rincian Biaya Operasional:</p>
              {expenseBreakdown.length === 0 ? (
                <p className="text-xs text-slate-500">Tidak ada pengeluaran pada periode ini.</p>
              ) : (
                <div className="space-y-1.5 pl-3">
                  {expenseBreakdown.map((item) => (
                    <div key={item.category} className="flex justify-between text-slate-600">
                      <span>
                        {item.category} ({item.percentage.toFixed(1)}%)
                      </span>
                      <span className="text-rose-600">-{formatIDR(item.amount)}</span>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="flex justify-between py-3 font-medium">
              <span className="text-slate-700">Total Biaya Operasional</span>
              <span className="text-rose-600">-{formatIDR(metrics.totalExpenses)}</span>
            </div>

            <div
              className={`flex justify-between rounded-lg px-4 py-4 text-base font-bold ${
                metrics.netProfit >= 0
                  ? "bg-emerald-600 text-white"
                  : "bg-rose-600 text-white"
              }`}
            >
              <span>Untung Bersih ({metrics.netMarginPct.toFixed(1)}%)</span>
              <span>{formatIDR(metrics.netProfit)}</span>
            </div>
          </div>

          <p className="rounded-lg border border-amber-200 bg-amber-50 px-3.5 py-2.5 text-xs text-amber-900">
            <strong>Catatan Estimasi Pajak:</strong> Angka di atas dihitung dari catatan yang Anda
            masukkan dan belum memperhitungkan pajak final/PPN resmi. Informasi pajak di aplikasi
            bersifat estimasi — bukan nasihat pajak atau akuntansi resmi.
          </p>
        </CardContent>
      </Card>
    </div>
  );
}
