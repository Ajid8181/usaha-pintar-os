import { redirect } from "next/navigation";
import { StockOpnameClient } from "@/components/stock-opname-client";
import { getActiveBusinessContext } from "@/lib/business-context";
import { canManageStock } from "@/lib/rbac";
import { createClient } from "@/lib/supabase/server";
import type { Product } from "@/types/database";

export default async function StockOpnamePage() {
  const ctx = await getActiveBusinessContext({ requireBusiness: true });
  if (!canManageStock(ctx.role)) {
    redirect("/stock");
  }

  const supabase = await createClient();
  const { data } = await supabase
    .from("products")
    .select("*")
    .eq("business_id", ctx.activeBusiness!.id)
    .eq("is_active", true)
    .order("name", { ascending: true });

  return <StockOpnameClient initialProducts={(data ?? []) as Product[]} />;
}
