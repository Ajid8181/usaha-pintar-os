import Link from "next/link";
import {
  AlertTriangle,
  ArrowUpRight,
  Boxes,
  Package,
  Plus,
  ShoppingCart,
  TrendingUp,
  Users,
  Wallet,
} from "lucide-react";
import { getActiveBusinessContext } from "@/lib/business-context";
import { buildDailyCashflowSeries, calculateProfitMetrics } from "@/lib/finance";
import { canCreateSale, canManageExpenses, canManageProducts } from "@/lib/rbac";
import { createClient } from "@/lib/supabase/server";
import { formatDateTimeID, formatIDR } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import type { Expense, Product, Sale } from "@/types/database";

export default async function DashboardPage() {
  const ctx = await getActiveBusinessContext({ requireBusiness: true });
  const business = ctx.activeBusiness!;
  const role = ctx.role!;
  const supabase = await createClient();

  const thirtyDaysAgo = new Date();
  thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);
  const sinceIso = thirtyDaysAgo.toISOString();
  const sinceDate = sinceIso.slice(0, 10);

  const [
    { data: salesData },
    { data: expensesData },
    { data: productsData },
    { count: customerCount },
  ] = await Promise.all([
    supabase
      .from("sales")
      .select("id, invoice_number, sold_at, payment_method, status, subtotal, discount, total, total_cost, profit, customers(id, name, phone)")
      .eq("business_id", business.id)
      .gte("sold_at", sinceIso)
      .order("sold_at", { ascending: false }),
    supabase
      .from("expenses")
      .select("id, category, amount, expense_date")
      .eq("business_id", business.id)
      .gte("expense_date", sinceDate)
      .order("expense_date", { ascending: false }),
    supabase
      .from("products")
      .select("id, name, stock, min_stock, unit")
      .eq("business_id", business.id)
      .eq("is_active", true)
      .order("stock", { ascending: true }),
    supabase
      .from("customers")
      .select("*", { count: "exact", head: true })
      .eq("business_id", business.id),
  ]);

  const sales = (salesData ?? []) as unknown as Sale[];
  const expenses = (expensesData ?? []) as unknown as Expense[];
  const products = (productsData ?? []) as unknown as Product[];

  const metrics = calculateProfitMetrics(sales, expenses);
  const cashflow = buildDailyCashflowSeries(sales, expenses, 14);
  const maxBarValue = Math.max(
    1,
    ...cashflow.map((d) => Math.max(d.revenue, d.expenses))
  );

  const lowStockProducts = products.filter((p) => p.stock <= p.min_stock);
  const recentSales = sales.slice(0, 6);

  return (
    <div className="space-y-6">
      {/* Header & Quick Actions */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            Dashboard Bisnis
          </h1>
          <p className="text-sm text-slate-500">
            Ringkasan performa 30 hari terakhir untuk <strong className="text-slate-700">{business.name}</strong>
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          {canCreateSale(role) && (
            <Link
              href="/pos"
              className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-3.5 py-2 text-sm font-medium text-white shadow-xs hover:bg-emerald-700"
            >
              <ShoppingCart className="h-4 w-4" />
              Buka Kasir POS
            </Link>
          )}
          {canManageProducts(role) && (
            <Link
              href="/products"
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
            >
              <Plus className="h-4 w-4" />
              Produk
            </Link>
          )}
          {canManageExpenses(role) && (
            <Link
              href="/expenses"
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
            >
              <Wallet className="h-4 w-4" />
              Pengeluaran
            </Link>
          )}
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Card>
          <CardHeader className="pb-2">
            <CardDescription className="flex items-center justify-between">
              <span>Omzet Bersih (30 Hari)</span>
              <TrendingUp className="h-4 w-4 text-emerald-600" />
            </CardDescription>
            <CardTitle className="text-2xl font-bold">{formatIDR(metrics.netRevenue)}</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-xs text-slate-500">
              {metrics.completedSalesCount} transaksi selesai · Rata-rata {formatIDR(metrics.averageOrderValue)}
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardDescription className="flex items-center justify-between">
              <span>Laba Bersih (30 Hari)</span>
              <ArrowUpRight className="h-4 w-4 text-emerald-600" />
            </CardDescription>
            <CardTitle
              className={`text-2xl font-bold ${
                metrics.netProfit >= 0 ? "text-emerald-700" : "text-rose-600"
              }`}
            >
              {formatIDR(metrics.netProfit)}
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-xs text-slate-500">
              Laba kotor {formatIDR(metrics.grossProfit)} · Margin bersih {metrics.netMarginPct.toFixed(1)}%
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardDescription className="flex items-center justify-between">
              <span>Pengeluaran (30 Hari)</span>
              <Wallet className="h-4 w-4 text-rose-500" />
            </CardDescription>
            <CardTitle className="text-2xl font-bold text-slate-900">
              {formatIDR(metrics.totalExpenses)}
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-xs text-slate-500">
              {expenses.length} catatan biaya operasional
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardDescription className="flex items-center justify-between">
              <span>Produk & Pelanggan</span>
              <Package className="h-4 w-4 text-sky-600" />
            </CardDescription>
            <CardTitle className="text-2xl font-bold">
              {products.length} <span className="text-sm font-normal text-slate-500">produk</span>
            </CardTitle>
          </CardHeader>
          <CardContent className="flex items-center justify-between text-xs text-slate-500">
            <span className="flex items-center gap-1">
              <Users className="h-3.5 w-3.5" /> {customerCount ?? 0} pelanggan
            </span>
            {lowStockProducts.length > 0 ? (
              <Badge variant="warning">{lowStockProducts.length} stok menipis</Badge>
            ) : (
              <Badge variant="default">Stok aman</Badge>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Cashflow Chart & Low Stock */}
      <div className="grid gap-6 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle>Arus Kas 14 Hari Terakhir</CardTitle>
            <CardDescription>Perbandingan pendapatan penjualan vs pengeluaran harian</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="flex h-56 items-end gap-2 pt-4">
              {cashflow.map((day) => {
                const revHeight = Math.round((day.revenue / maxBarValue) * 100);
                const expHeight = Math.round((day.expenses / maxBarValue) * 100);
                return (
                  <div
                    key={day.date}
                    className="group flex flex-1 flex-col items-center gap-1.5"
                    title={`${day.label}: Omzet ${formatIDR(day.revenue)} | Biaya ${formatIDR(day.expenses)}`}
                  >
                    <div className="flex h-44 w-full items-end justify-center gap-0.5">
                      <div
                        className="w-1/2 max-w-[14px] rounded-t bg-emerald-500 transition-all group-hover:bg-emerald-600"
                        style={{ height: `${Math.max(revHeight, day.revenue > 0 ? 4 : 0)}%` }}
                      />
                      <div
                        className="w-1/2 max-w-[14px] rounded-t bg-rose-400 transition-all group-hover:bg-rose-500"
                        style={{ height: `${Math.max(expHeight, day.expenses > 0 ? 4 : 0)}%` }}
                      />
                    </div>
                    <span className="text-[10px] text-slate-400 truncate max-w-full">
                      {day.label.split(" ")[0]}
                    </span>
                  </div>
                );
              })}
            </div>
            <div className="mt-4 flex items-center gap-4 text-xs text-slate-500">
              <span className="flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-xs bg-emerald-500" /> Pendapatan
              </span>
              <span className="flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-xs bg-rose-400" /> Pengeluaran
              </span>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0">
            <div>
              <CardTitle>Peringatan Stok</CardTitle>
              <CardDescription>Produk di bawah batas minimum</CardDescription>
            </div>
            <Boxes className="h-4 w-4 text-amber-600" />
          </CardHeader>
          <CardContent>
            {lowStockProducts.length === 0 ? (
              <div className="rounded-lg bg-emerald-50 p-4 text-center text-sm text-emerald-700">
                Semua stok produk berada di atas batas minimum.
              </div>
            ) : (
              <div className="space-y-2.5">
                {lowStockProducts.slice(0, 6).map((p) => (
                  <div
                    key={p.id}
                    className="flex items-center justify-between rounded-lg border border-amber-100 bg-amber-50/50 px-3 py-2"
                  >
                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium text-slate-900">{p.name}</p>
                      <p className="text-xs text-slate-500">Min: {p.min_stock} {p.unit}</p>
                    </div>
                    <Badge variant={p.stock === 0 ? "destructive" : "warning"}>
                      <AlertTriangle className="mr-1 h-3 w-3" />
                      {p.stock} {p.unit}
                    </Badge>
                  </div>
                ))}
                <Link
                  href="/stock"
                  className="block pt-1 text-center text-xs font-semibold text-emerald-600 hover:underline"
                >
                  Kelola Stok Sekarang →
                </Link>
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Recent Transactions */}
      <Card>
        <CardHeader className="flex flex-row items-center justify-between">
          <div>
            <CardTitle>Transaksi Terbaru</CardTitle>
            <CardDescription>Riwayat penjualan terakhir di bisnis ini</CardDescription>
          </div>
          <Link href="/sales" className="text-xs font-semibold text-emerald-600 hover:underline">
            Lihat Semua →
          </Link>
        </CardHeader>
        <CardContent>
          {recentSales.length === 0 ? (
            <p className="py-6 text-center text-sm text-slate-500">
              Belum ada transaksi tercatat. Mulai transaksi pertama Anda di Kasir POS.
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="border-b border-slate-200 text-xs text-slate-500">
                    <th className="pb-2.5 font-medium">Invoice</th>
                    <th className="pb-2.5 font-medium">Waktu</th>
                    <th className="pb-2.5 font-medium">Pelanggan</th>
                    <th className="pb-2.5 font-medium">Metode</th>
                    <th className="pb-2.5 font-medium text-right">Total</th>
                    <th className="pb-2.5 font-medium text-right">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {recentSales.map((sale) => (
                    <tr key={sale.id}>
                      <td className="py-3 font-mono text-xs font-medium text-slate-900">
                        {sale.invoice_number}
                      </td>
                      <td className="py-3 text-slate-600">{formatDateTimeID(sale.sold_at)}</td>
                      <td className="py-3 text-slate-700">
                        {sale.customers?.name ?? "Pelanggan Umum"}
                      </td>
                      <td className="py-3 uppercase text-xs font-medium text-slate-600">
                        {sale.payment_method}
                      </td>
                      <td className="py-3 text-right font-semibold text-slate-900">
                        {formatIDR(sale.total)}
                      </td>
                      <td className="py-3 text-right">
                        <Badge variant={sale.status === "completed" ? "default" : "destructive"}>
                          {sale.status === "completed" ? "Selesai" : "Dibatalkan"}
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
    </div>
  );
}
