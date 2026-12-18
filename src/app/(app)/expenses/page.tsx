import { getActiveBusinessContext } from "@/lib/business-context";
import { canManageExpenses } from "@/lib/rbac";
import { createClient } from "@/lib/supabase/server";
import { ExpensesManager } from "@/components/expenses-manager";
import type { Expense } from "@/types/database";

export default async function ExpensesPage() {
  const ctx = await getActiveBusinessContext({ requireBusiness: true });
  const supabase = await createClient();

  const { data } = await supabase
    .from("expenses")
    .select("*")
    .eq("business_id", ctx.activeBusiness!.id)
    .order("expense_date", { ascending: false })
    .order("created_at", { ascending: false })
    .limit(200);

  return (
    <ExpensesManager
      initialExpenses={(data ?? []) as Expense[]}
      canManage={canManageExpenses(ctx.role)}
    />
  );
}
