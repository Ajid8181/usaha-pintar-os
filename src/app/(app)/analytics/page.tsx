import Link from "next/link";
import { getActiveBusinessContext } from "@/lib/business-context";
import {
  aggregateExpensesByCategory,
  aggregateProductPerformance,
  allocateSaleDiscountsToItems,
  calculateProfitMetrics,
  isInventoryPurchaseExpense,
} from "@/lib/finance";
import { createClient } from "@/lib/supabase/server";
import { formatIDR, getTimezoneDayRangeIso, toISODateString } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import type { Expense, Product, Sale, SaleItem } from "@/types/database";

export default async function AnalyticsPage({
  searchParams,
}: {
  searchParams: Promise<{ from?: string; to?: string }>;
}) {
  const ctx = await getActiveBusinessContext({ requireBusiness: true });
  const business = ctx.activeBusiness!;
  const supabase = await createClient();

  const params = await searchParams;
  const timeZone = business.timezone || "Asia/Jakarta";
  const now = new Date();
  const todayStr = toISODateString(now, timeZone);
  const firstOfMonthStr = `${todayStr.slice(0, 7)}-01`;
  const d7 = new Date(now);
  d7.setDate(d7.getDate() - 6);
  const d30 = new Date(now);
  d30.setDate(d30.getDate() - 29);

  const fromDate = params.from ?? firstOfMonthStr;
  const toDate = params.to ?? todayStr;
  const { startIso, endIso } = getTimezoneDayRangeIso(fromDate, toDate, timeZone);

  const [{ data: salesData }, { data: saleItemsData }, { data: expensesData }, { data: productsData }] =
    await Promise.all([
      supabase
        .from("sales")
        .select("id, status, subtotal, discount, total, total_cost, profit, payment_method, sold_at")
        .eq("business_id", business.id)
        .gte("sold_at", startIso)
        .lte("sold_at", endIso),
      supabase
        .from("sale_items")
        .select("sale_id, product_name, quantity, unit_price, unit_cost, subtotal, profit")
        .eq("business_id", business.id),
      supabase
        .from("expenses")
        .select("*")
        .eq("business_id", business.id)
        .gte("expense_date", fromDate)
        .lte("expense_date", toDate),
      supabase
        .from("products")
        .select("id, name, stock, unit, sell_price, product_type, is_active")
        .eq("business_id", business.id)
        .eq("is_active", true),
    ]);

  const sales = (salesData ?? []) as Sale[];
  const rawSaleItems = (saleItemsData ?? []) as unknown as SaleItem[];
  const expenses = (expensesData ?? []) as Expense[];
  const activeProducts = ((productsData ?? []) as unknown as Product[]).filter(
    (p) => p.product_type !== "ingredient"
  );

  const operatingExpenses = expenses.filter((e) => !isInventoryPurchaseExpense(e));
  const metrics = calculateProfitMetrics(sales, expenses);

  // Filter to completed sales in period & allocate sale-level discount proportionally
  const reconciledItems = allocateSaleDiscountsToItems(rawSaleItems, sales);
  const topProducts = aggregateProductPerformance(reconciledItems);
  const expenseCategories = aggregateExpensesByCategory(operatingExpenses);

  const totalProdRevenue = topProducts.reduce((sum, p) => sum + p.revenue, 0);
  const totalProdCost = topProducts.reduce((sum, p) => sum + p.cost, 0);
  const totalProdProfit = topProducts.reduce((sum, p) => sum + p.profit, 0);

  const paymentBreakdown = new Map<string, { count: number; total: number }>();
  const hourlyCounts = Array.from({ length: 24 }, (_, hour) => ({ hour, count: 0, total: 0 }));
  for (const s of sales) {
    if (s.status !== "completed") continue;
    const prev = paymentBreakdown.get(s.payment_method) ?? { count: 0, total: 0 };
    prev.count += 1;
    prev.total += Number(s.total || 0);
    paymentBreakdown.set(s.payment_method, prev);

    const hourStr = new Intl.DateTimeFormat("en-GB", {
      hour: "2-digit",
      hour12: false,
      timeZone,
    }).format(new Date(s.sold_at));
    const h = Number(hourStr);
    if (Number.isInteger(h) && h >= 0 && h < 24) {
      hourlyCounts[h].count += 1;
      hourlyCounts[h].total += Number(s.total || 0);
    }
  }
  const activeHours = hourlyCounts.filter((h) => h.count > 0);
  const maxHourCount = Math.max(1, ...activeHours.map((h) => h.count));
  const peakHour = activeHours.reduce(
    (best, cur) => (cur.count > (best?.count ?? 0) ? cur : best),
    null as { hour: number; count: number; total: number } | null
  );

  const soldProductNames = new Set(topProducts.map((p) => p.productName.toLowerCase()));
  const slowProducts = activeProducts.filter(
    (p) => !soldProductNames.has(p.name.toLowerCase())
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">Analisis Keuntungan</h1>
          <p className="text-sm text-slate-600">
            Periode <strong>{fromDate}</strong> s/d <strong>{toDate}</strong> · Harga & modal historis saat transaksi
          </p>
        </div>
        <Link
          href={`/reports?from=${fromDate}&to=${toDate}`}
          className="inline-flex h-9 items-center justify-center rounded-lg border border-slate-200 bg-white px-3.5 text-sm font-medium text-slate-700 hover:bg-slate-50"
        >
          Lihat Laporan Periode Sama →
        </Link>
      </div>

      {/* Interactive Date Filter */}
      <Card>
        <CardContent className="flex flex-col gap-3 pt-5 md:flex-row md:items-center md:justify-between">
          <div className="flex flex-wrap gap-1.5 text-xs">
            <Link
              href={`/analytics?from=${todayStr}&to=${todayStr}`}
              className="rounded-full border border-slate-200 bg-slate-50 px-3 py-1.5 font-semibold text-slate-700 hover:border-emerald-300"
            >
              Hari Ini
            </Link>
            <Link
              href={`/analytics?from=${toISODateString(d7, timeZone)}&to=${todayStr}`}
              className="rounded-full border border-slate-200 bg-slate-50 px-3 py-1.5 font-semibold text-slate-700 hover:border-emerald-300"
            >
              7 Hari
            </Link>
            <Link
              href={`/analytics?from=${firstOfMonthStr}&to=${todayStr}`}
              className="rounded-full border border-slate-200 bg-slate-50 px-3 py-1.5 font-semibold text-slate-700 hover:border-emerald-300"
            >
              Bulan Ini
            </Link>
            <Link
              href={`/analytics?from=${toISODateString(d30, timeZone)}&to=${todayStr}`}
              className="rounded-full border border-slate-200 bg-slate-50 px-3 py-1.5 font-semibold text-slate-700 hover:border-emerald-300"
            >
              30 Hari
            </Link>
          </div>
          <form method="GET" action="/analytics" className="flex flex-wrap items-center gap-2 text-xs">
            <input
              type="date"
              name="from"
              defaultValue={fromDate}
              aria-label="Dari tanggal"
              className="h-9 rounded-lg border border-slate-200 bg-white px-2.5 text-slate-900"
            />
            <span className="text-slate-400">s/d</span>
            <input
              type="date"
              name="to"
              defaultValue={toDate}
              aria-label="Sampai tanggal"
              className="h-9 rounded-lg border border-slate-200 bg-white px-2.5 text-slate-900"
            />
            <button
              type="submit"
              className="h-9 rounded-lg bg-emerald-600 px-3.5 font-semibold text-white hover:bg-emerald-700 cursor-pointer"
            >
              Terapkan
            </button>
          </form>
        </CardContent>
      </Card>

      {/* Margin Summary */}
      <div className="grid gap-4 sm:grid-cols-3">
        <Card>
          <CardHeader className="pb-2">
            <CardDescription>Margin Laba Kotor</CardDescription>
            <CardTitle className="text-2xl font-bold text-emerald-700">
              {metrics.grossMarginPct.toFixed(1)}%
            </CardTitle>
          </CardHeader>
          <CardContent className="text-xs text-slate-500">
            Laba Kotor {formatIDR(metrics.grossProfit)} dari Omzet {formatIDR(metrics.netRevenue)}
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardDescription>Margin Laba Bersih</CardDescription>
            <CardTitle
              className={`text-2xl font-bold ${
                metrics.netMarginPct >= 0 ? "text-emerald-700" : "text-rose-600"
              }`}
            >
              {metrics.netMarginPct.toFixed(1)}%
            </CardTitle>
          </CardHeader>
          <CardContent className="text-xs text-slate-500">
            Setelah beban operasional {formatIDR(metrics.totalExpenses)} (pembelian stok dipisah di arus kas)
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardDescription>Nilai Transaksi Rata-Rata</CardDescription>
            <CardTitle className="text-2xl font-bold text-slate-900">
              {formatIDR(metrics.averageOrderValue)}
            </CardTitle>
          </CardHeader>
          <CardContent className="text-xs text-slate-500">
            Dari {metrics.completedSalesCount} transaksi selesai
          </CardContent>
        </Card>
      </div>

      {/* Product Profitability Ranking */}
      <Card>
        <CardHeader>
          <CardTitle>Produk Paling Menguntungkan</CardTitle>
          <CardDescription>
            Omzet bersih per produk sudah dikurangi alokasi diskon proporsional. Modal (HPP) diambil dari snapshot saat transaksi.
          </CardDescription>
        </CardHeader>
        <CardContent>
          {topProducts.length === 0 ? (
            <p className="py-8 text-center text-sm text-slate-500">
              Belum ada data penjualan produk pada periode {fromDate} s/d {toDate}.
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[640px] text-left text-sm">
                <thead>
                  <tr className="border-b border-slate-200 text-xs text-slate-600">
                    <th className="px-2 pb-3 font-medium">Produk</th>
                    <th className="px-2 pb-3 font-medium text-right">Terjual</th>
                    <th className="px-2 pb-3 font-medium text-right">Omzet Bersih</th>
                    <th className="px-2 pb-3 font-medium text-right">HPP</th>
                    <th className="px-2 pb-3 font-medium text-right">Laba Kotor</th>
                    <th className="px-2 pb-3 font-medium text-right">Margin</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {topProducts.map((p) => (
                    <tr key={p.productName}>
                      <td className="px-2 py-3 font-medium text-slate-900">{p.productName}</td>
                      <td className="px-2 py-3 text-right text-slate-700">{p.quantitySold}</td>
                      <td className="px-2 py-3 text-right text-slate-700">
                        {formatIDR(p.revenue)}
                        {p.discountAllocated > 0 && (
                          <span className="block text-[11px] text-slate-500">
                            (diskon -{formatIDR(p.discountAllocated)})
                          </span>
                        )}
                      </td>
                      <td className="px-2 py-3 text-right text-slate-600">{formatIDR(p.cost)}</td>
                      <td className="px-2 py-3 text-right font-semibold text-emerald-700">
                        {formatIDR(p.profit)}
                      </td>
                      <td className="px-2 py-3 text-right">
                        <Badge variant={p.marginPct >= 20 ? "default" : "warning"}>
                          {p.marginPct.toFixed(1)}%
                        </Badge>
                      </td>
                    </tr>
                  ))}
                </tbody>
                <tfoot>
                  <tr className="border-t-2 border-slate-200 bg-slate-50 font-semibold text-slate-900">
                    <td className="px-2 py-3">Total (Rekonsiliasi Laporan)</td>
                    <td className="px-2 py-3 text-right">
                      {topProducts.reduce((s, p) => s + p.quantitySold, 0)}
                    </td>
                    <td className="px-2 py-3 text-right">{formatIDR(totalProdRevenue)}</td>
                    <td className="px-2 py-3 text-right">{formatIDR(totalProdCost)}</td>
                    <td className="px-2 py-3 text-right text-emerald-700">
                      {formatIDR(totalProdProfit)}
                    </td>
                    <td className="px-2 py-3 text-right">
                      {totalProdRevenue > 0
                        ? `${((totalProdProfit / totalProdRevenue) * 100).toFixed(1)}%`
                        : "0.0%"}
                    </td>
                  </tr>
                </tfoot>
              </table>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Payment Methods & Operating Expense Categories */}
      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Metode Pembayaran</CardTitle>
          </CardHeader>
          <CardContent>
            {paymentBreakdown.size === 0 ? (
              <p className="py-6 text-center text-sm text-slate-500">Belum ada transaksi.</p>
            ) : (
              <div className="space-y-3">
                {Array.from(paymentBreakdown.entries()).map(([method, v]) => (
                  <div
                    key={method}
                    className="flex items-center justify-between rounded-lg border border-slate-100 bg-slate-50 px-3.5 py-2.5 text-sm"
                  >
                    <div>
                      <span className="font-semibold uppercase text-slate-900">{method}</span>
                      <span className="ml-2 text-xs text-slate-500">({v.count} transaksi)</span>
                    </div>
                    <span className="font-semibold text-slate-900">{formatIDR(v.total)}</span>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Distribusi Beban Operasional</CardTitle>
            <CardDescription>Tidak termasuk pembelian persediaan/stok</CardDescription>
          </CardHeader>
          <CardContent>
            {expenseCategories.length === 0 ? (
              <p className="py-6 text-center text-sm text-slate-500">
                Belum ada beban operasional pada periode ini.
              </p>
            ) : (
              <div className="space-y-3">
                {expenseCategories.map((c) => (
                  <div key={c.category} className="space-y-1">
                    <div className="flex justify-between text-sm">
                      <span className="font-medium text-slate-700">{c.category}</span>
                      <span className="font-semibold text-slate-900">
                        {formatIDR(c.amount)} ({c.percentage.toFixed(1)}%)
                      </span>
                    </div>
                    <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100">
                      <div
                        className="h-full rounded-full bg-rose-500"
                        style={{ width: `${Math.min(100, c.percentage)}%` }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Peak Hours & Slow Products */}
      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Jam Paling Ramai</CardTitle>
            <CardDescription>
              {peakHour
                ? `Puncak transaksi pukul ${String(peakHour.hour).padStart(2, "0")}:00 (${peakHour.count} transaksi)`
                : "Distribusi jam transaksi selesai"}
            </CardDescription>
          </CardHeader>
          <CardContent>
            {activeHours.length === 0 ? (
              <p className="py-6 text-center text-sm text-slate-500">
                Belum ada transaksi pada periode ini.
              </p>
            ) : (
              <div className="space-y-2.5">
                {activeHours.map((h) => {
                  const isPeak = peakHour?.hour === h.hour;
                  return (
                    <div key={h.hour} className="space-y-1">
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-mono font-semibold text-slate-800">
                          {String(h.hour).padStart(2, "0")}:00 – {String(h.hour).padStart(2, "0")}:59
                        </span>
                        <span className="tabular-nums text-slate-600">
                          <strong className="text-slate-900">{h.count}</strong> struk · {formatIDR(h.total)}
                        </span>
                      </div>
                      <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100">
                        <div
                          className={`h-full rounded-full ${isPeak ? "bg-amber-500" : "bg-emerald-500"}`}
                          style={{ width: `${Math.max(6, (h.count / maxHourCount) * 100)}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Produk Lambat Laku</CardTitle>
            <CardDescription>
              Produk jualan aktif yang belum terjual pada periode ini ({slowProducts.length})
            </CardDescription>
          </CardHeader>
          <CardContent>
            {slowProducts.length === 0 ? (
              <p className="py-6 text-center text-sm text-emerald-700 font-medium">
                Mantap! Semua produk jualan aktif memiliki penjualan pada periode ini.
              </p>
            ) : (
              <div className="max-h-72 space-y-2 overflow-y-auto">
                {slowProducts.slice(0, 15).map((p) => (
                  <div
                    key={p.id}
                    className="flex items-center justify-between gap-2 rounded-xl border border-slate-100 bg-slate-50 px-3 py-2 text-xs"
                  >
                    <span className="truncate font-semibold text-slate-900">{p.name}</span>
                    <span className="shrink-0 tabular-nums text-slate-500">
                      Stok: {p.stock} {p.unit}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
