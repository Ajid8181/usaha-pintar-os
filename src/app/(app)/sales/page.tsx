import { getActiveBusinessContext } from "@/lib/business-context";
import { canVoidSale } from "@/lib/rbac";
import { mergePaymentSettings, mergeReceiptSettings } from "@/lib/settings-types";
import { createClient } from "@/lib/supabase/server";
import { SalesHistory } from "@/components/sales-history";
import type { Sale } from "@/types/database";

export default async function SalesPage() {
  const ctx = await getActiveBusinessContext({ requireBusiness: true });
  const supabase = await createClient();
  const business = ctx.activeBusiness!;

  const { data } = await supabase
    .from("sales")
    .select("*, customers(id, name, phone)")
    .eq("business_id", business.id)
    .order("sold_at", { ascending: false })
    .limit(200);

  const rawSales = (data ?? []) as Sale[];
  const cashierIds = Array.from(
    new Set(rawSales.map((s) => s.cashier_id).filter((id): id is string => Boolean(id)))
  );
  const cashierMap = new Map<string, string>();
  if (cashierIds.length > 0) {
    const { data: profiles } = await supabase
      .from("profiles")
      .select("id, full_name, email")
      .in("id", cashierIds);
    for (const p of profiles ?? []) {
      cashierMap.set(p.id, p.full_name || p.email || "Kasir");
    }
  }

  const enrichedSales: Sale[] = rawSales.map((s) => ({
    ...s,
    cashier_name: s.cashier_id ? cashierMap.get(s.cashier_id) ?? "Kasir" : "Kasir",
  }));

  return (
    <SalesHistory
      initialSales={enrichedSales}
      canVoid={canVoidSale(ctx.role)}
      businessName={business.name}
      businessAddress={business.address}
      businessPhone={business.phone}
      businessLogoUrl={business.logo_url ?? null}
      businessTimezone={business.timezone || "Asia/Jakarta"}
      receiptSettings={mergeReceiptSettings(business.receipt_settings)}
      paymentSettings={mergePaymentSettings(business.payment_settings)}
      taxLabel={business.tax_label || "Pajak"}
    />
  );
}
