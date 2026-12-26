import { redirect } from "next/navigation";
import { getActiveBusinessContext } from "@/lib/business-context";
import { canCreateSale } from "@/lib/rbac";
import { DEFAULT_LOYALTY_SETTINGS, mergePaymentSettings, mergeReceiptSettings } from "@/lib/settings-types";
import { createClient } from "@/lib/supabase/server";
import { PosTerminal } from "@/components/pos-terminal";
import type { Customer, Product } from "@/types/database";

export default async function PosPage() {
  const ctx = await getActiveBusinessContext({ requireBusiness: true });
  if (!canCreateSale(ctx.role)) {
    redirect("/dashboard");
  }

  const supabase = await createClient();
  const business = ctx.activeBusiness!;

  const [{ data: products }, { data: customers }] = await Promise.all([
    supabase
      .from("products")
      .select("*")
      .eq("business_id", business.id)
      .eq("is_active", true)
      .order("name", { ascending: true }),
    supabase
      .from("customers")
      .select("*")
      .eq("business_id", business.id)
      .order("name", { ascending: true }),
  ]);

  const sellableProducts = ((products ?? []) as Product[]).filter(
    (p) => p.product_type !== "ingredient"
  );

  return (
    <PosTerminal
      businessId={business.id}
      businessName={business.name}
      businessPhone={business.phone}
      businessAddress={business.address}
      businessLogoUrl={business.logo_url ?? null}
      businessTimezone={business.timezone || "Asia/Jakarta"}
      cashierName={ctx.profile?.full_name || ctx.user.email}
      receiptSettings={mergeReceiptSettings(business.receipt_settings)}
      paymentSettings={mergePaymentSettings(business.payment_settings)}
      loyaltySettings={{ ...DEFAULT_LOYALTY_SETTINGS, ...(business.loyalty_settings ?? {}) }}
      taxEnabled={Boolean(business.tax_enabled)}
      taxLabel={business.tax_label || "Pajak"}
      taxPercent={Number(business.tax_percent ?? 0)}
      products={sellableProducts}
      customers={(customers ?? []) as Customer[]}
    />
  );
}
