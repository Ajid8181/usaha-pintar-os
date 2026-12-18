import { getActiveBusinessContext } from "@/lib/business-context";
import { canManageStock } from "@/lib/rbac";
import { createClient } from "@/lib/supabase/server";
import { StockManager } from "@/components/stock-manager";
import type { Product, StockMovement } from "@/types/database";

export default async function StockPage() {
  const ctx = await getActiveBusinessContext({ requireBusiness: true });
  const supabase = await createClient();
  const businessId = ctx.activeBusiness!.id;

  const [{ data: products }, { data: movements }] = await Promise.all([
    supabase
      .from("products")
      .select("*")
      .eq("business_id", businessId)
      .order("name", { ascending: true }),
    supabase
      .from("stock_movements")
      .select("*, products(id, name, sku, unit)")
      .eq("business_id", businessId)
      .order("created_at", { ascending: false })
      .limit(100),
  ]);

  return (
    <StockManager
      initialProducts={(products ?? []) as Product[]}
      initialMovements={(movements ?? []) as StockMovement[]}
      canAdjust={canManageStock(ctx.role)}
    />
  );
}
