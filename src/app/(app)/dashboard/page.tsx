import Link from "next/link";
import {
  AlertTriangle,
  ArrowUpRight,
  Award,
  FileSpreadsheet,
  PackagePlus,
  Receipt,
  ShoppingCart,
  TrendingUp,
  Wallet,
} from "lucide-react";
import { CountUp } from "@/components/count-up";
import { DashboardAreaChart } from "@/components/dashboard-charts";
import { getActiveBusinessContext } from "@/lib/business-context";
import {
  aggregateProductPerformance,
  allocateSaleDiscountsToItems,
  buildDailyCashflowSeries,
  calculateProfitMetrics,
} from "@/lib/finance";
import { PAYMENT_LABELS } from "@/lib/pos-calc";
import { canCreateSale } from "@/lib/rbac";
import { createClient } from "@/lib/supabase/server";
import { formatDateTimeID, formatIDR, getTimezoneDayRangeIso, toISODateString } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import type { Expense, Product, Sale, SaleItem } from "@/types/database";

type DashboardPeriod = "today" | "7d" | "30d" | "month";

const DASHBOARD_PERIOD_LABELS: Record<DashboardPeriod, string> = {
  today: "Hari Ini",
  "7d": "7 Hari",
  "30d": "30 Hari",
  month: "Bulan Ini",
};

export default async function DashboardPage({
  searchParams,
}: {
  searchParams: Promise<{ period?: string }>;
}) {
  const ctx = await getActiveBusinessContext({ requireBusiness: true });
  const business = ctx.activeBusiness!;
  const role = ctx.role!;
  const timeZone = business.timezone || "Asia/Jakarta";
  const supabase = await createClient();

  const resolvedParams = await searchParams;
  const period: DashboardPeriod =
    resolvedParams.period === "today" ||
    resolvedParams.period === "7d" ||
    resolvedParams.period === "month"
      ? resolvedParams.period
      : "30d";

  const now = new Date();
  const todayStr = toISODateString(now, timeZone);
  const d7 = new Date(now);
  d7.setDate(d7.getDate() - 6);
  const d30 = new Date(now);
  d30.setDate(d30.getDate() - 29);

  const fromDate =
    period === "today"
      ? todayStr
      : period === "7d"
      ? toISODateString(d7, timeZone)
      : period === "month"
      ? `${todayStr.slice(0, 7)}-01`
      : toISODateString(d30, timeZone);

  const { startIso: sinceIso, endIso } = getTimezoneDayRangeIso(fromDate, todayStr, timeZone);
  const sinceDate = fromDate;
  const periodLabel = DASHBOARD_PERIOD_LABELS[period];

  const [
    { data: salesData },
    { data: saleItemsData },
    { data: expensesData },
    { data: productsData },
  ] = await Promise.all([
    supabase
      .from("sales")
      .select("id, invoice_number, sold_at, payment_method, status, subtotal, discount, total, total_cost, profit, customers(id, name, phone)")
      .eq("business_id", business.id)
      .gte("sold_at", sinceIso)
      .lte("sold_at", endIso)
      .order("sold_at", { ascending: false }),
    supabase
      .from("sale_items")
      .select("sale_id, product_name, quantity, unit_price, unit_cost, subtotal, profit")
      .eq("business_id", business.id),
    supabase
      .from("expenses")
      .select("*")
      .eq("business_id", business.id)
      .gte("expense_date", sinceDate)
      .order("expense_date", { ascending: false }),
    supabase
      .from("products")
      .select("id, name, stock, min_stock, unit")
      .eq("business_id", business.id)
      .eq("is_active", true)
      .order("stock", { ascending: true }),
  ]);

  const sales = (salesData ?? []) as unknown as Sale[];
  const rawSaleItems = (saleItemsData ?? []) as unknown as SaleItem[];
  const expenses = (expensesData ?? []) as unknown as Expense[];
  const products = (productsData ?? []) as unknown as Product[];

  const metrics = calculateProfitMetrics(sales, expenses);
  const series7 = buildDailyCashflowSeries(sales, expenses, 7);
  const series30 = buildDailyCashflowSeries(sales, expenses, 30);

  const reconciledItems = allocateSaleDiscountsToItems(rawSaleItems, sales);
  const topProducts = aggregateProductPerformance(reconciledItems).slice(0, 5);
  const maxProfit = Math.max(1, ...topProducts.map((p) => p.profit));

  const lowStockProducts = products.filter((p) => p.stock <= p.min_stock);
  const recentSales = sales.slice(0, 6);

  const paymentBreakdown = new Map<string, { count: number; total: number }>();
  for (const s of sales) {
    if (s.status !== "completed") continue;
    const prev = paymentBreakdown.get(s.payment_method) ?? { count: 0, total: 0 };
    prev.count += 1;
    prev.total += Number(s.total || 0);
    paymentBreakdown.set(s.payment_method, prev);
  }

  const isBrandNew = products.length === 0 && sales.length === 0;
  const heroMessage =
    metrics.netProfit > 0 && lowStockProducts.length === 0
      ? "Untung bersihmu positif. Stok aman, kasir siap ngebut."
      : metrics.netProfit > 0
      ? `Untung bersihmu positif. Perhatikan ${lowStockProducts.length} barang yang hampir habis.`
      : sales.length > 0
      ? "Pantau beban operasional dan produk margin tertinggi untuk dongkrak untung."
      : "Siap mencatat penjualan pertamamu hari ini.";

  return (
    <div className="space-y-6">
      {/* Period Quick Filter */}
      {!isBrandNew && (
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="text-xs font-medium text-slate-500">
            Menampilkan ringkasan periode <strong className="text-slate-900">{periodLabel}</strong>
          </p>
          <div className="inline-flex flex-wrap rounded-xl border border-slate-200 bg-white p-1 text-xs">
            {(["today", "7d", "30d", "month"] as DashboardPeriod[]).map((p) => (
              <Link
                key={p}
                href={`/dashboard?period=${p}`}
                className={`rounded-lg px-3 py-1.5 font-semibold transition ${
                  period === p
                    ? "bg-emerald-500 text-emerald-950 shadow-xs"
                    : "text-slate-600 hover:text-slate-900"
                }`}
              >
                {DASHBOARD_PERIOD_LABELS[p]}
              </Link>
            ))}
          </div>
        </div>
      )}

      {/* Guided Empty State for brand-new businesses */}
      {isBrandNew ? (
        <div className="glass-hero p-7 sm:p-10 text-white space-y-6">
          <span className="inline-flex items-center gap-2 rounded-full border border-emerald-300/30 bg-emerald-400/15 px-3 py-1 text-xs font-semibold text-emerald-200">
            <span className="h-2 w-2 rounded-full bg-emerald-400 animate-pulse" />
            MULAI USAHA BARU
          </span>
          <div className="max-w-2xl space-y-2">
            <h1 className="text-2xl sm:text-4xl font-extrabold tracking-[-0.02em]">
              Selamat datang di {business.name}
            </h1>
            <p className="text-sm sm:text-base text-emerald-100/85">
              Ikuti 2 langkah singkat ini agar ringkasan untung bersihmu langsung hidup:
            </p>
          </div>
          <div className="flex flex-wrap gap-3">
            <Link
              href="/products"
              className="btn-emerald-grad inline-flex h-12 items-center gap-2 rounded-xl px-6 text-sm"
            >
              <PackagePlus className="h-4 w-4" />
              1. Tambah Produk Pertama
            </Link>
            <Link
              href="/pos"
              className="inline-flex h-12 items-center gap-2 rounded-xl border border-white/20 bg-white/10 px-6 text-sm font-semibold text-white hover:bg-white/15"
            >
              <ShoppingCart className="h-4 w-4" />
              2. Buka Kasir
            </Link>
          </div>
        </div>
      ) : (
        /* Fintech Hero Banner */
        <section className="glass-hero relative overflow-hidden p-6 sm:p-8 text-white">
          <div className="relative z-10 flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
            <div className="space-y-3 max-w-xl">
              <span className="inline-flex items-center gap-2 rounded-full border border-emerald-300/30 bg-emerald-400/15 px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-emerald-200">
                <span className="h-2 w-2 rounded-full bg-emerald-400 animate-pulse" />
                LIVE HARI INI
              </span>
              <h1 className="text-2xl sm:text-3xl font-extrabold tracking-[-0.02em] leading-tight">
                {heroMessage}
              </h1>
              <div className="flex flex-wrap gap-2.5 pt-1">
                {canCreateSale(role) && (
                  <Link
                    href="/pos"
                    className="btn-emerald-grad inline-flex h-11 items-center gap-2 rounded-xl px-5 text-sm"
                  >
                    <ShoppingCart className="h-4 w-4" />
                    Buka Kasir
                  </Link>
                )}
                <Link
                  href="/reports"
                  className="inline-flex h-11 items-center gap-2 rounded-xl border border-white/20 bg-white/10 px-5 text-sm font-semibold text-white backdrop-blur hover:bg-white/15"
                >
                  <FileSpreadsheet className="h-4 w-4" />
                  Lihat Laporan
                </Link>
              </div>
            </div>

            {/* Hero Glass Net Profit Card */}
            <div className="rounded-[22px] border border-white/15 bg-white/10 p-5 backdrop-blur-xl min-w-[260px] sm:min-w-[300px] space-y-3">
              <div className="flex items-center justify-between text-xs text-emerald-100/80">
                <span>Untung Bersih ({periodLabel})</span>
                <span className="rounded-full bg-emerald-400/20 px-2.5 py-0.5 font-semibold text-emerald-200 tabular-nums">
                  Margin {metrics.netMarginPct.toFixed(1)}%
                </span>
              </div>
              <p className="text-3xl sm:text-4xl font-extrabold tracking-[-0.03em] text-white">
                <CountUp key={`${period}-${metrics.netProfit}`} value={metrics.netProfit} currency />
              </p>
              <div className="grid grid-cols-2 gap-3 border-t border-white/15 pt-3 text-xs">
                <div>
                  <p className="text-emerald-100/70">Omzet</p>
                  <p className="font-bold tabular-nums text-white">{formatIDR(metrics.netRevenue)}</p>
                </div>
                <div>
                  <p className="text-emerald-100/70">Transaksi</p>
                  <p className="font-bold tabular-nums text-white">
                    {metrics.completedSalesCount} selesai
                  </p>
                </div>
              </div>
            </div>
          </div>
        </section>
      )}

      {/* 4 Key Stat Cards */}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Card className="hover-lift animate-stagger animate-stagger-1">
          <CardHeader className="pb-2">
            <CardDescription className="flex items-center justify-between">
              <span>Omzet Bersih</span>
              <TrendingUp className="h-4 w-4 text-emerald-500" aria-hidden="true" />
            </CardDescription>
            <CardTitle className="text-2xl font-extrabold">
              <CountUp value={metrics.netRevenue} currency />
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-xs text-slate-500">Periode {periodLabel} setelah diskon</p>
          </CardContent>
        </Card>

        <Card className="hover-lift animate-stagger animate-stagger-2">
          <CardHeader className="pb-2">
            <CardDescription className="flex items-center justify-between">
              <span>Transaksi</span>
              <Receipt className="h-4 w-4 text-emerald-500" aria-hidden="true" />
            </CardDescription>
            <CardTitle className="text-2xl font-extrabold">
              <CountUp value={metrics.completedSalesCount} />
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-xs text-slate-500 tabular-nums">
              Rata-rata {formatIDR(metrics.averageOrderValue)} / struk
            </p>
          </CardContent>
        </Card>

        <Card className="hover-lift animate-stagger animate-stagger-3">
          <CardHeader className="pb-2">
            <CardDescription className="flex items-center justify-between">
              <span>Produk Terlaris</span>
              <Award className="h-4 w-4 text-emerald-500" aria-hidden="true" />
            </CardDescription>
            <CardTitle className="text-lg font-bold truncate">
              {topProducts[0]?.productName ?? "Belum ada"}
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-xs text-slate-500 tabular-nums">
              {topProducts[0]
                ? `${topProducts[0].quantitySold} terjual · ${formatIDR(topProducts[0].profit)} laba`
                : "Mulai catat transaksi di kasir"}
            </p>
          </CardContent>
        </Card>

        <Link href="/stock" className="block group">
          <Card
            className={`hover-lift animate-stagger animate-stagger-4 h-full ${
              lowStockProducts.length > 0 ? "border-amber-300" : ""
            }`}
          >
            <CardHeader className="pb-2">
              <CardDescription className="flex items-center justify-between">
                <span>Stok Menipis</span>
                <AlertTriangle
                  className={`h-4 w-4 ${
                    lowStockProducts.length > 0 ? "text-amber-500" : "text-emerald-500"
                  }`}
                  aria-hidden="true"
                />
              </CardDescription>
              <CardTitle
                className={`text-2xl font-extrabold ${
                  lowStockProducts.length > 0 ? "text-amber-700" : "text-emerald-700"
                }`}
              >
                {lowStockProducts.length > 0
                  ? `${lowStockProducts.length} Produk`
                  : "Aman"}
              </CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-xs text-slate-500 truncate">
                {lowStockProducts.length > 0
                  ? `${lowStockProducts[0].name} (sisa ${lowStockProducts[0].stock} ${lowStockProducts[0].unit})`
                  : "Semua stok di atas batas minimum"}
              </p>
            </CardContent>
          </Card>
        </Link>
      </div>

      {/* Area Chart & Top Profitable Products */}
      <div className="grid gap-6 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle>Tren Penjualan</CardTitle>
            <CardDescription>
              Pantau ritme omzet harian dan identifikasi hari paling ramai
            </CardDescription>
          </CardHeader>
          <CardContent>
            <DashboardAreaChart series7={series7} series30={series30} />
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0">
            <div>
              <CardTitle>Paling Menguntungkan</CardTitle>
              <CardDescription>Kontribusi laba kotor teratas</CardDescription>
            </div>
            <ArrowUpRight className="h-4 w-4 text-emerald-500" aria-hidden="true" />
          </CardHeader>
          <CardContent className="space-y-3.5">
            {topProducts.length === 0 ? (
              <p className="py-8 text-center text-sm text-slate-500">
                Belum ada data penjualan.
              </p>
            ) : (
              topProducts.map((p) => (
                <div key={p.productName} className="space-y-1.5">
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <span className="truncate font-semibold text-slate-900">
                      {p.productName}
                    </span>
                    <span className="shrink-0 tabular-nums font-bold text-emerald-700">
                      {formatIDR(p.profit)}
                    </span>
                  </div>
                  <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100">
                    <div
                      className="h-full rounded-full bg-gradient-to-r from-emerald-500 to-emerald-400"
                      style={{ width: `${Math.max(6, (p.profit / maxProfit) * 100)}%` }}
                    />
                  </div>
                </div>
              ))
            )}
          </CardContent>
        </Card>
      </div>

      {/* Payment Breakdown & Recent Sales */}
      <div className="grid min-w-0 gap-6 lg:grid-cols-3">
        <Card className="min-w-0">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Wallet className="h-4 w-4 shrink-0 text-emerald-500" aria-hidden="true" />
              Metode Pembayaran
            </CardTitle>
            <CardDescription>Distribusi periode {periodLabel}</CardDescription>
          </CardHeader>
          <CardContent className="space-y-2.5">
            {paymentBreakdown.size === 0 ? (
              <p className="py-6 text-center text-sm text-slate-500">Belum ada transaksi.</p>
            ) : (
              Array.from(paymentBreakdown.entries()).map(([method, v]) => (
                <div
                  key={method}
                  className="flex min-w-0 flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-100 bg-slate-50 px-3.5 py-2.5 text-sm"
                >
                  <div className="min-w-0 truncate">
                    <span className="font-semibold text-slate-900">
                      {PAYMENT_LABELS[method as keyof typeof PAYMENT_LABELS] ?? method}
                    </span>
                    <span className="ml-1.5 text-xs text-slate-500 tabular-nums">({v.count})</span>
                  </div>
                  <span className="shrink-0 tabular-nums font-bold text-slate-900">
                    {formatIDR(v.total)}
                  </span>
                </div>
              ))
            )}
          </CardContent>
        </Card>

        <Card className="min-w-0 lg:col-span-2">
          <CardHeader className="flex flex-row items-start justify-between gap-3">
            <div className="min-w-0">
              <CardTitle>Transaksi Terbaru</CardTitle>
              <CardDescription className="truncate">
                Riwayat penjualan terakhir di {business.name}
              </CardDescription>
            </div>
            <Link
              href="/sales"
              className="shrink-0 whitespace-nowrap text-xs font-semibold text-emerald-600 hover:underline"
            >
              Lihat Semua →
            </Link>
          </CardHeader>
          <CardContent className="min-w-0">
            {recentSales.length === 0 ? (
              <p className="py-6 text-center text-sm text-slate-500">
                Belum ada transaksi tercatat. Mulai transaksi pertama di Kasir.
              </p>
            ) : (
              <>
                {/* Mobile card list (zero horizontal overflow) */}
                <div className="space-y-2.5 sm:hidden">
                  {recentSales.map((sale) => (
                    <Link
                      key={sale.id}
                      href="/sales"
                      className="block rounded-xl border border-slate-100 bg-slate-50 p-3 transition hover:border-emerald-200"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <p className="truncate font-mono text-xs font-semibold text-slate-900">
                            {sale.invoice_number}
                          </p>
                          <p className="mt-0.5 truncate text-xs text-slate-600">
                            {sale.customers?.name ?? "Pelanggan Umum"}
                          </p>
                        </div>
                        <Badge
                          className="shrink-0"
                          variant={sale.status === "completed" ? "default" : "destructive"}
                        >
                          {sale.status === "completed" ? "Selesai" : "Dibatalkan"}
                        </Badge>
                      </div>
                      <div className="mt-2 flex items-center justify-between gap-2 border-t border-slate-200/70 pt-2">
                        <span className="truncate text-[11px] text-slate-500">
                          {formatDateTimeID(sale.sold_at, timeZone)}
                        </span>
                        <span className="shrink-0 tabular-nums text-sm font-bold text-slate-900">
                          {formatIDR(sale.total)}
                        </span>
                      </div>
                    </Link>
                  ))}
                </div>

                {/* Desktop table */}
                <div className="hidden overflow-x-auto sm:block">
                  <table className="w-full min-w-[540px] text-left text-sm">
                    <thead>
                      <tr className="border-b border-slate-200 text-xs text-slate-500">
                        <th className="px-2 pb-2.5 font-medium">Struk</th>
                        <th className="px-2 pb-2.5 font-medium">Waktu</th>
                        <th className="px-2 pb-2.5 font-medium">Pelanggan</th>
                        <th className="px-2 pb-2.5 font-medium text-right">Total</th>
                        <th className="px-2 pb-2.5 font-medium text-right">Status</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {recentSales.map((sale) => (
                        <tr key={sale.id}>
                          <td className="px-2 py-3 font-mono text-xs font-medium text-slate-900">
                            {sale.invoice_number}
                          </td>
                          <td className="whitespace-nowrap px-2 py-3 text-xs text-slate-600">
                            {formatDateTimeID(sale.sold_at, timeZone)}
                          </td>
                          <td className="px-2 py-3 text-slate-700">
                            {sale.customers?.name ?? "Pelanggan Umum"}
                          </td>
                          <td className="whitespace-nowrap px-2 py-3 text-right tabular-nums font-bold text-slate-900">
                            {formatIDR(sale.total)}
                          </td>
                          <td className="px-2 py-3 text-right">
                            <Badge variant={sale.status === "completed" ? "default" : "destructive"}>
                              {sale.status === "completed" ? "Selesai" : "Dibatalkan"}
                            </Badge>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
