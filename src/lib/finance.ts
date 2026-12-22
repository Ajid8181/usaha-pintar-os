import type { Expense, Sale, SaleItem } from "@/types/database";

export const INVENTORY_CATEGORY_LEGACY = "Bahan Baku & Stok";

/**
 * Determine whether an expense is an inventory/stock purchase (excluded from
 * Profit/Loss so it is not double-counted with HPP / COGS, while still shown
 * in cashflow). Legacy rows without the boolean flag fall back to category name.
 */
export function isInventoryPurchaseExpense(
  expense: Pick<Expense, "category"> & { is_inventory_purchase?: boolean | null }
): boolean {
  if (typeof expense.is_inventory_purchase === "boolean") {
    return expense.is_inventory_purchase;
  }
  return expense.category === INVENTORY_CATEGORY_LEGACY;
}

export interface ProfitMetrics {
  grossRevenue: number;
  totalDiscounts: number;
  netRevenue: number;
  totalCogs: number;
  grossProfit: number;
  totalExpenses: number; // Operating expenses only (masuk Laba/Rugi)
  totalInventoryPurchases: number; // Pembelian persediaan/stok (hanya arus kas)
  totalCashOut: number; // totalExpenses + totalInventoryPurchases
  netProfit: number;
  grossMarginPct: number;
  netMarginPct: number;
  completedSalesCount: number;
  averageOrderValue: number;
}

export function calculateProfitMetrics(
  sales: Pick<Sale, "status" | "subtotal" | "discount" | "total" | "total_cost" | "profit">[],
  expenses: (Pick<Expense, "category" | "amount"> & { is_inventory_purchase?: boolean | null })[]
): ProfitMetrics {
  const completedSales = sales.filter((s) => s.status === "completed");

  const grossRevenue = completedSales.reduce((sum, s) => sum + Number(s.subtotal || 0), 0);
  const totalDiscounts = completedSales.reduce((sum, s) => sum + Number(s.discount || 0), 0);
  const netRevenue = completedSales.reduce((sum, s) => sum + Number(s.total || 0), 0);
  const totalCogs = completedSales.reduce((sum, s) => sum + Number(s.total_cost || 0), 0);
  const grossProfit = netRevenue - totalCogs;

  const operatingExpenses = expenses.filter((e) => !isInventoryPurchaseExpense(e));
  const inventoryExpenses = expenses.filter((e) => isInventoryPurchaseExpense(e));

  const totalExpenses = operatingExpenses.reduce((sum, e) => sum + Number(e.amount || 0), 0);
  const totalInventoryPurchases = inventoryExpenses.reduce(
    (sum, e) => sum + Number(e.amount || 0),
    0
  );
  const totalCashOut = totalExpenses + totalInventoryPurchases;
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
    totalInventoryPurchases,
    totalCashOut,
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
  expenses: number; // All cash-out (operating + inventory purchases)
  operatingExpenses: number;
  profit: number;
}

export function buildDailyCashflowSeries(
  sales: Pick<Sale, "status" | "total" | "profit" | "sold_at">[],
  expenses: (Pick<Expense, "category" | "amount" | "expense_date"> & {
    is_inventory_purchase?: boolean | null;
  })[],
  days = 14
): DailySeriesPoint[] {
  const map = new Map<
    string,
    { revenue: number; grossProfit: number; expenses: number; operatingExpenses: number }
  >();
  const now = new Date();

  for (let i = days - 1; i >= 0; i--) {
    const d = new Date(now);
    d.setDate(now.getDate() - i);
    const key = d.toISOString().slice(0, 10);
    map.set(key, { revenue: 0, grossProfit: 0, expenses: 0, operatingExpenses: 0 });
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
      const amt = Number(e.amount || 0);
      entry.expenses += amt;
      if (!isInventoryPurchaseExpense(e)) {
        entry.operatingExpenses += amt;
      }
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
      operatingExpenses: v.operatingExpenses,
      profit: v.grossProfit - v.operatingExpenses,
    };
  });
}

export interface ProductPerformance {
  productName: string;
  quantitySold: number;
  grossRevenue: number;
  discountAllocated: number;
  revenue: number; // Net revenue after proportional discount allocation
  cost: number; // Snapshot COGS: qty * unit_cost at transaction time
  profit: number; // revenue - cost
  marginPct: number;
}

export type ReconciledSaleItem = Pick<
  SaleItem,
  "product_name" | "quantity" | "subtotal" | "unit_cost" | "profit"
> & {
  sale_id?: string;
  unit_price?: number;
  allocated_discount?: number;
};

/**
 * Allocate each completed sale's discount proportionally across its snapshot
 * `sale_items` so that:
 *   sum(item.netRevenue) === sale.total
 *   sum(item.cost) === sale.total_cost
 *   sum(item.profit) === sale.profit
 * Uses snapshot `unit_price` and `unit_cost` from `sale_items` — never current product prices.
 */
export function allocateSaleDiscountsToItems(
  items: (Pick<SaleItem, "sale_id" | "product_name" | "quantity" | "unit_price" | "unit_cost" | "subtotal" | "profit">)[],
  sales: Pick<Sale, "id" | "status" | "discount">[]
): ReconciledSaleItem[] {
  const completedSaleMap = new Map<string, { discount: number }>();
  for (const s of sales) {
    if (s.status === "completed") {
      completedSaleMap.set(s.id, { discount: Number(s.discount || 0) });
    }
  }

  const bySale = new Map<string, typeof items>();
  for (const item of items) {
    if (!completedSaleMap.has(item.sale_id)) continue;
    const list = bySale.get(item.sale_id) ?? [];
    list.push(item);
    bySale.set(item.sale_id, list);
  }

  const result: ReconciledSaleItem[] = [];
  for (const [saleId, saleItems] of bySale.entries()) {
    const saleDiscount = completedSaleMap.get(saleId)?.discount ?? 0;
    const itemGrossList = saleItems.map((it) => {
      const qty = Number(it.quantity || 0);
      const unitPrice = Number(it.unit_price || 0);
      return unitPrice > 0 ? qty * unitPrice : Number(it.subtotal || 0);
    });
    const saleGross = itemGrossList.reduce((a, b) => a + b, 0);

    let remainingDiscount = saleDiscount;
    saleItems.forEach((it, idx) => {
      const gross = itemGrossList[idx];
      let share = 0;
      if (saleDiscount > 0 && saleGross > 0) {
        if (idx === saleItems.length - 1) {
          share = Math.max(0, remainingDiscount);
        } else {
          share = Math.round((gross / saleGross) * saleDiscount);
          share = Math.min(share, remainingDiscount);
          remainingDiscount -= share;
        }
      }
      result.push({
        sale_id: it.sale_id,
        product_name: it.product_name,
        quantity: Number(it.quantity || 0),
        unit_price: Number(it.unit_price || 0),
        unit_cost: Number(it.unit_cost || 0),
        subtotal: gross,
        allocated_discount: share,
        profit: gross - share - Number(it.unit_cost || 0) * Number(it.quantity || 0),
      });
    });
  }

  return result;
}

export function aggregateProductPerformance(
  items: ReconciledSaleItem[]
): ProductPerformance[] {
  const grouped = new Map<
    string,
    { quantitySold: number; grossRevenue: number; discountAllocated: number; cost: number }
  >();

  for (const item of items) {
    const qty = Number(item.quantity || 0);
    const gross =
      item.unit_price !== undefined && Number(item.unit_price) > 0
        ? qty * Number(item.unit_price)
        : Number(item.subtotal || 0);
    const discount = Number(item.allocated_discount || 0);
    const cost = Number(item.unit_cost || 0) * qty;

    const existing = grouped.get(item.product_name) ?? {
      quantitySold: 0,
      grossRevenue: 0,
      discountAllocated: 0,
      cost: 0,
    };
    existing.quantitySold += qty;
    existing.grossRevenue += gross;
    existing.discountAllocated += discount;
    existing.cost += cost;
    grouped.set(item.product_name, existing);
  }

  return Array.from(grouped.entries())
    .map(([productName, v]) => {
      const revenue = v.grossRevenue - v.discountAllocated;
      const profit = revenue - v.cost;
      return {
        productName,
        quantitySold: v.quantitySold,
        grossRevenue: v.grossRevenue,
        discountAllocated: v.discountAllocated,
        revenue,
        cost: v.cost,
        profit,
        marginPct: revenue > 0 ? (profit / revenue) * 100 : 0,
      };
    })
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
