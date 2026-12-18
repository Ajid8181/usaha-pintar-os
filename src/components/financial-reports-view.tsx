"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Download, Filter } from "lucide-react";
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
      ["Laporan Laba Rugi", businessName],
      ["Periode", `${fromDate} s/d ${toDate}`],
      [""],
      ["Pos Keuangan", "Nilai (IDR)"],
      ["Penjualan Kotor", String(metrics.grossRevenue)],
      ["Diskon Penjualan", String(-metrics.totalDiscounts)],
      ["Pendapatan Bersih", String(metrics.netRevenue)],
      ["Harga Pokok Penjualan (HPP)", String(-metrics.totalCogs)],
      ["Laba Kotor", String(metrics.grossProfit)],
      ["Total Beban Operasional", String(-metrics.totalExpenses)],
      ["Laba Bersih", String(metrics.netProfit)],
      [""],
      ["Rincian Beban Operasional", "Nilai (IDR)"],
      ...expenseBreakdown.map((e) => [e.category, String(e.amount)]),
    ];

    const csvContent = rows.map((r) => r.map((c) => `"${c}"`).join(",")).join("\n");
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
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">Laporan Keuangan</h1>
          <p className="text-sm text-slate-500">
            Laporan Laba Rugi (Income Statement) berdasarkan transaksi & pengeluaran aktual
          </p>
        </div>
        <Button variant="outline" onClick={handleExportCsv}>
          <Download className="h-4 w-4" />
          Ekspor CSV
        </Button>
      </div>

      {/* Period Filter */}
      <Card>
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
              Terapkan Periode
            </Button>
          </form>
        </CardContent>
      </Card>

      {/* Income Statement */}
      <Card>
        <CardHeader>
          <CardTitle>Laporan Laba Rugi — {businessName}</CardTitle>
          <CardDescription>
            Periode {fromDate} sampai {toDate} ({metrics.completedSalesCount} transaksi selesai)
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="divide-y divide-slate-100 text-sm">
            <div className="flex justify-between py-3">
              <span className="text-slate-700">Penjualan Kotor (Gross Revenue)</span>
              <span className="font-medium text-slate-900">{formatIDR(metrics.grossRevenue)}</span>
            </div>
            <div className="flex justify-between py-3">
              <span className="text-slate-700">Potongan / Diskon Penjualan</span>
              <span className="text-rose-600">-{formatIDR(metrics.totalDiscounts)}</span>
            </div>
            <div className="flex justify-between bg-slate-50 px-3 py-3 font-semibold">
              <span>Pendapatan Bersih (Net Revenue)</span>
              <span>{formatIDR(metrics.netRevenue)}</span>
            </div>
            <div className="flex justify-between py-3">
              <span className="text-slate-700">Harga Pokok Penjualan (HPP / COGS)</span>
              <span className="text-rose-600">-{formatIDR(metrics.totalCogs)}</span>
            </div>
            <div className="flex justify-between bg-emerald-50/60 px-3 py-3 font-semibold text-emerald-900">
              <span>Laba Kotor (Gross Profit · {metrics.grossMarginPct.toFixed(1)}%)</span>
              <span>{formatIDR(metrics.grossProfit)}</span>
            </div>

            <div className="py-3">
              <p className="mb-2 font-medium text-slate-800">Rincian Beban Operasional:</p>
              {expenseBreakdown.length === 0 ? (
                <p className="text-xs text-slate-400">Tidak ada pengeluaran pada periode ini.</p>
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
              <span className="text-slate-700">Total Beban Operasional</span>
              <span className="text-rose-600">-{formatIDR(metrics.totalExpenses)}</span>
            </div>

            <div
              className={`flex justify-between rounded-lg px-4 py-4 text-base font-bold ${
                metrics.netProfit >= 0
                  ? "bg-emerald-600 text-white"
                  : "bg-rose-600 text-white"
              }`}
            >
              <span>Laba Bersih (Net Profit · {metrics.netMarginPct.toFixed(1)}%)</span>
              <span>{formatIDR(metrics.netProfit)}</span>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
