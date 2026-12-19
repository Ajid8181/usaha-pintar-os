import { redirect } from "next/navigation";
import { getActiveBusinessContext } from "@/lib/business-context";
import { canCreateSale } from "@/lib/rbac";
import { createClient } from "@/lib/supabase/server";
import { PosTerminal } from "@/components/pos-terminal";
import type { Customer, Product } from "@/types/database";

export default async function PosPage() {
  const ctx = await getActiveBusinessContext({ requireBusiness: true });
  if (!canCreateSale(ctx.role)) {
    redirect("/dashboard");
  }

  const supabase = await createClient();
  const businessId = ctx.activeBusiness!.id;

  const [{ data: products }, { data: customers }] = await Promise.all([
    supabase
      .from("products")
      .select("*")
      .eq("business_id", businessId)
      .eq("is_active", true)
      .order("name", { ascending: true }),
    supabase
      .from("customers")
      .select("*")
      .eq("business_id", businessId)
      .order("name", { ascending: true }),
  ]);

  return (
    <PosTerminal
      businessName={ctx.activeBusiness!.name}
      businessPhone={ctx.activeBusiness!.phone}
      businessAddress={ctx.activeBusiness!.address}
      products={(products ?? []) as Product[]}
      customers={(customers ?? []) as Customer[]}
    />
  );
}
