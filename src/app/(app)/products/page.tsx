import { getActiveBusinessContext } from "@/lib/business-context";
import { canManageProducts } from "@/lib/rbac";
import { createClient } from "@/lib/supabase/server";
import { ProductsManager } from "@/components/products-manager";
import type { Product } from "@/types/database";

export default async function ProductsPage() {
  const ctx = await getActiveBusinessContext({ requireBusiness: true });
  const supabase = await createClient();

  const { data } = await supabase
    .from("products")
    .select("*")
    .eq("business_id", ctx.activeBusiness!.id)
    .order("created_at", { ascending: false });

  return (
    <ProductsManager
      initialProducts={(data ?? []) as Product[]}
      canEdit={canManageProducts(ctx.role)}
      businessId={ctx.activeBusiness!.id}
    />
  );
}
