import type { Expense, Sale, SaleItem } from "@/types/database";

export interface ProfitMetrics {
  grossRevenue: number;
  totalDiscounts: number;
  netRevenue: number;
  totalCogs: number;
  grossProfit: number;
  totalExpenses: number;
  netProfit: number;
  grossMarginPct: number;
  netMarginPct: number;
  completedSalesCount: number;
  averageOrderValue: number;
}

export function calculateProfitMetrics(
  sales: Pick<Sale, "status" | "subtotal" | "discount" | "total" | "total_cost" | "profit">[],
  expenses: Pick<Expense, "amount">[]
): ProfitMetrics {
  const completedSales = sales.filter((s) => s.status === "completed");

  const grossRevenue = completedSales.reduce((sum, s) => sum + Number(s.subtotal || 0), 0);
  const totalDiscounts = completedSales.reduce((sum, s) => sum + Number(s.discount || 0), 0);
  const netRevenue = completedSales.reduce((sum, s) => sum + Number(s.total || 0), 0);
  const totalCogs = completedSales.reduce((sum, s) => sum + Number(s.total_cost || 0), 0);
  const grossProfit = netRevenue - totalCogs;
  const totalExpenses = expenses.reduce((sum, e) => sum + Number(e.amount || 0), 0);
  const netProfit = grossProfit - totalExpenses;

  const grossMarginPct = netRevenue > 0 ? (grossProfit / netRevenue) * 100 : 0;
  const netMarginPct = netRevenue > 0 ? (netProfit / netRevenue) * 100 : 0;
  const completedSalesCount = completedSales.length;
  const averageOrderValue = completedSalesCount > 0 ? netRevenue / completedSalesCount : 0;

  return {
    grossRevenue,
    totalDiscounts,
    netRevenue,
    totalCogs,
    grossProfit,
    totalExpenses,
    netProfit,
    grossMarginPct,
    netMarginPct,
    completedSalesCount,
    averageOrderValue,
  };
}

export interface DailySeriesPoint {
  date: string;
  label: string;
  revenue: number;
  expenses: number;
  profit: number;
}

export function buildDailyCashflowSeries(
  sales: Pick<Sale, "status" | "total" | "profit" | "sold_at">[],
  expenses: Pick<Expense, "amount" | "expense_date">[],
  days = 14
): DailySeriesPoint[] {
  const map = new Map<string, { revenue: number; grossProfit: number; expenses: number }>();
  const now = new Date();

  for (let i = days - 1; i >= 0; i--) {
    const d = new Date(now);
    d.setDate(now.getDate() - i);
    const key = d.toISOString().slice(0, 10);
    map.set(key, { revenue: 0, grossProfit: 0, expenses: 0 });
  }

  for (const s of sales) {
    if (s.status !== "completed") continue;
    const key = s.sold_at.slice(0, 10);
    const entry = map.get(key);
    if (entry) {
      entry.revenue += Number(s.total || 0);
      entry.grossProfit += Number(s.profit || 0);
    }
  }

  for (const e of expenses) {
    const key = e.expense_date.slice(0, 10);
    const entry = map.get(key);
    if (entry) {
      entry.expenses += Number(e.amount || 0);
    }
  }

  return Array.from(map.entries()).map(([date, v]) => {
    const d = new Date(`${date}T00:00:00`);
    const label = new Intl.DateTimeFormat("id-ID", {
      day: "2-digit",
      month: "short",
    }).format(d);
    return {
      date,
      label,
      revenue: v.revenue,
      expenses: v.expenses,
      profit: v.grossProfit - v.expenses,
    };
  });
}

export interface ProductPerformance {
  productName: string;
  quantitySold: number;
  revenue: number;
  cost: number;
  profit: number;
  marginPct: number;
}

export function aggregateProductPerformance(
  items: Pick<SaleItem, "product_name" | "quantity" | "subtotal" | "unit_cost" | "profit">[]
): ProductPerformance[] {
  const grouped = new Map<string, { quantitySold: number; revenue: number; cost: number; profit: number }>();

  for (const item of items) {
    const existing = grouped.get(item.product_name) ?? {
      quantitySold: 0,
      revenue: 0,
      cost: 0,
      profit: 0,
    };
    existing.quantitySold += Number(item.quantity || 0);
    existing.revenue += Number(item.subtotal || 0);
    existing.cost += Number(item.unit_cost || 0) * Number(item.quantity || 0);
    existing.profit += Number(item.profit || 0);
    grouped.set(item.product_name, existing);
  }

  return Array.from(grouped.entries())
    .map(([productName, v]) => ({
      productName,
      quantitySold: v.quantitySold,
      revenue: v.revenue,
      cost: v.cost,
      profit: v.profit,
      marginPct: v.revenue > 0 ? (v.profit / v.revenue) * 100 : 0,
    }))
    .sort((a, b) => b.profit - a.profit);
}

export interface ExpenseCategoryBreakdown {
  category: string;
  amount: number;
  percentage: number;
}

export function aggregateExpensesByCategory(
  expenses: Pick<Expense, "category" | "amount">[]
): ExpenseCategoryBreakdown[] {
  const total = expenses.reduce((sum, e) => sum + Number(e.amount || 0), 0);
  const map = new Map<string, number>();

  for (const e of expenses) {
    map.set(e.category, (map.get(e.category) ?? 0) + Number(e.amount || 0));
  }

  return Array.from(map.entries())
    .map(([category, amount]) => ({
      category,
      amount,
      percentage: total > 0 ? (amount / total) * 100 : 0,
    }))
    .sort((a, b) => b.amount - a.amount);
}
