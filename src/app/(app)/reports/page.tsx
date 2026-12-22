import { getActiveBusinessContext } from "@/lib/business-context";
import {
  aggregateExpensesByCategory,
  calculateProfitMetrics,
  isInventoryPurchaseExpense,
} from "@/lib/finance";
import { createClient } from "@/lib/supabase/server";
import { toISODateString } from "@/lib/utils";
import { FinancialReportsView } from "@/components/financial-reports-view";
import type { Expense, Sale } from "@/types/database";

export default async function ReportsPage({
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

  const [{ data: salesData }, { data: expensesData }] = await Promise.all([
    supabase
      .from("sales")
      .select("status, subtotal, discount, total, total_cost, profit, sold_at")
      .eq("business_id", business.id)
      .gte("sold_at", `${fromDate}T00:00:00.000Z`)
      .lte("sold_at", `${toDate}T23:59:59.999Z`),
    supabase
      .from("expenses")
      .select("*")
      .eq("business_id", business.id)
      .gte("expense_date", fromDate)
      .lte("expense_date", toDate),
  ]);

  const sales = (salesData ?? []) as Sale[];
  const expenses = (expensesData ?? []) as Expense[];
  const operatingExpenses = expenses.filter((e) => !isInventoryPurchaseExpense(e));
  const inventoryExpenses = expenses.filter((e) => isInventoryPurchaseExpense(e));

  const metrics = calculateProfitMetrics(sales, expenses);
  const expenseBreakdown = aggregateExpensesByCategory(operatingExpenses);
  const inventoryBreakdown = aggregateExpensesByCategory(inventoryExpenses);

  return (
    <FinancialReportsView
      businessName={business.name}
      fromDate={fromDate}
      toDate={toDate}
      metrics={metrics}
      expenseBreakdown={expenseBreakdown}
      inventoryBreakdown={inventoryBreakdown}
    />
  );
}
