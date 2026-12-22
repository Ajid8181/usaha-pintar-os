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
import { formatIDR, toISODateString } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import type { Expense, Sale, SaleItem } from "@/types/database";

export default async function AnalyticsPage({
  searchParams,
}: {
  searchParams: Promise<{ from?: string; to?: string }>;
}) {
  const ctx = await getActiveBusinessContext({ requireBusiness: true });
  const business = ctx.activeBusiness!;
  const supabase = await createClient();

  const params = await searchParams;
  const now = new Date();
  const firstOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);

  const fromDate = params.from ?? toISODateString(firstOfMonth);
  const toDate = params.to ?? toISODateString(now);

  const [{ data: salesData }, { data: saleItemsData }, { data: expensesData }] =
    await Promise.all([
      supabase
        .from("sales")
        .select("id, status, subtotal, discount, total, total_cost, profit, payment_method, sold_at")
        .eq("business_id", business.id)
        .gte("sold_at", `${fromDate}T00:00:00.000Z`)
        .lte("sold_at", `${toDate}T23:59:59.999Z`),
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
    ]);

  const sales = (salesData ?? []) as Sale[];
  const rawSaleItems = (saleItemsData ?? []) as unknown as SaleItem[];
  const expenses = (expensesData ?? []) as Expense[];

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
  for (const s of sales) {
    if (s.status !== "completed") continue;
    const prev = paymentBreakdown.get(s.payment_method) ?? { count: 0, total: 0 };
    prev.count += 1;
    prev.total += Number(s.total || 0);
    paymentBreakdown.set(s.payment_method, prev);
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">Analisis Keuntungan</h1>
          <p className="text-sm text-slate-600">
            Periode <strong>{fromDate}</strong> s/d <strong>{toDate}</strong> · Menggunakan harga & modal historis saat transaksi
          </p>
        </div>
        <Link
          href={`/reports?from=${fromDate}&to=${toDate}`}
          className="inline-flex h-9 items-center justify-center rounded-lg border border-slate-200 bg-white px-3.5 text-sm font-medium text-slate-700 hover:bg-slate-50"
        >
          Lihat Laporan Periode Sama →
        </Link>
      </div>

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
    </div>
  );
}
