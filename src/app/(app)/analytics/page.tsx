import { getActiveBusinessContext } from "@/lib/business-context";
import {
  aggregateExpensesByCategory,
  aggregateProductPerformance,
  calculateProfitMetrics,
} from "@/lib/finance";
import { createClient } from "@/lib/supabase/server";
import { formatIDR } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import type { Expense, Sale, SaleItem } from "@/types/database";

export default async function AnalyticsPage() {
  const ctx = await getActiveBusinessContext({ requireBusiness: true });
  const business = ctx.activeBusiness!;
  const supabase = await createClient();

  const thirtyDaysAgo = new Date();
  thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);
  const sinceIso = thirtyDaysAgo.toISOString();
  const sinceDate = sinceIso.slice(0, 10);

  const [{ data: salesData }, { data: saleItemsData }, { data: expensesData }] =
    await Promise.all([
      supabase
        .from("sales")
        .select("id, status, subtotal, discount, total, total_cost, profit, payment_method")
        .eq("business_id", business.id)
        .gte("sold_at", sinceIso),
      supabase
        .from("sale_items")
        .select("product_name, quantity, subtotal, unit_cost, profit, sales!inner(status, sold_at)")
        .eq("business_id", business.id)
        .eq("sales.status", "completed")
        .gte("sales.sold_at", sinceIso),
      supabase
        .from("expenses")
        .select("category, amount")
        .eq("business_id", business.id)
        .gte("expense_date", sinceDate),
    ]);

  const sales = (salesData ?? []) as Sale[];
  const saleItems = (saleItemsData ?? []) as unknown as SaleItem[];
  const expenses = (expensesData ?? []) as Expense[];

  const metrics = calculateProfitMetrics(sales, expenses);
  const topProducts = aggregateProductPerformance(saleItems);
  const expenseCategories = aggregateExpensesByCategory(expenses);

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
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">Analisis Keuntungan</h1>
        <p className="text-sm text-slate-500">
          Evaluasi margin produk, metode pembayaran, dan struktur biaya 30 hari terakhir
        </p>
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
            Setelah dikurangi beban operasional {formatIDR(metrics.totalExpenses)}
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
          <CardDescription>Urutan kontribusi laba kotor tertinggi (30 hari terakhir)</CardDescription>
        </CardHeader>
        <CardContent>
          {topProducts.length === 0 ? (
            <p className="py-8 text-center text-sm text-slate-500">
              Belum ada data penjualan produk dalam 30 hari terakhir.
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="border-b border-slate-200 text-xs text-slate-500">
                    <th className="pb-3 font-medium">Produk</th>
                    <th className="pb-3 font-medium text-right">Terjual</th>
                    <th className="pb-3 font-medium text-right">Omzet</th>
                    <th className="pb-3 font-medium text-right">HPP</th>
                    <th className="pb-3 font-medium text-right">Laba Kotor</th>
                    <th className="pb-3 font-medium text-right">Margin</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {topProducts.map((p) => (
                    <tr key={p.productName}>
                      <td className="py-3 font-medium text-slate-900">{p.productName}</td>
                      <td className="py-3 text-right text-slate-700">{p.quantitySold}</td>
                      <td className="py-3 text-right text-slate-700">{formatIDR(p.revenue)}</td>
                      <td className="py-3 text-right text-slate-500">{formatIDR(p.cost)}</td>
                      <td className="py-3 text-right font-semibold text-emerald-700">
                        {formatIDR(p.profit)}
                      </td>
                      <td className="py-3 text-right">
                        <Badge variant={p.marginPct >= 20 ? "default" : "warning"}>
                          {p.marginPct.toFixed(1)}%
                        </Badge>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Payment Methods & Expense Categories */}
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
            <CardTitle>Distribusi Pengeluaran</CardTitle>
          </CardHeader>
          <CardContent>
            {expenseCategories.length === 0 ? (
              <p className="py-6 text-center text-sm text-slate-500">Belum ada pengeluaran.</p>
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
