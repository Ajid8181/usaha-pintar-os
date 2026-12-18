import { getActiveBusinessContext } from "@/lib/business-context";
import { canVoidSale } from "@/lib/rbac";
import { createClient } from "@/lib/supabase/server";
import { SalesHistory } from "@/components/sales-history";
import type { Sale } from "@/types/database";

export default async function SalesPage() {
  const ctx = await getActiveBusinessContext({ requireBusiness: true });
  const supabase = await createClient();

  const { data } = await supabase
    .from("sales")
    .select("*, customers(id, name, phone)")
    .eq("business_id", ctx.activeBusiness!.id)
    .order("sold_at", { ascending: false })
    .limit(200);

  return (
    <SalesHistory
      initialSales={(data ?? []) as Sale[]}
      canVoid={canVoidSale(ctx.role)}
    />
  );
}
