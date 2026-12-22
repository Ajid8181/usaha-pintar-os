import { notFound } from "next/navigation";
import { CustomerDetailClient } from "@/components/customer-detail-client";
import { getActiveBusinessContext } from "@/lib/business-context";
import { canManageCustomers } from "@/lib/rbac";
import { isUuid } from "@/lib/security";
import { DEFAULT_LOYALTY_SETTINGS } from "@/lib/settings-types";
import { createClient } from "@/lib/supabase/server";
import type { Customer, CustomerDebtLog, Sale } from "@/types/database";

export default async function CustomerDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  if (!isUuid(id)) notFound();

  const ctx = await getActiveBusinessContext({ requireBusiness: true });
  const business = ctx.activeBusiness!;
  const supabase = await createClient();

  const [{ data: customer }, { data: sales }, { data: debtLogs }] = await Promise.all([
    supabase
      .from("customers")
      .select("*")
      .eq("id", id)
      .eq("business_id", business.id)
      .maybeSingle(),
    supabase
      .from("sales")
      .select("*")
      .eq("business_id", business.id)
      .eq("customer_id", id)
      .order("sold_at", { ascending: false })
      .limit(100),
    supabase
      .from("customer_debt_logs")
      .select("*")
      .eq("business_id", business.id)
      .eq("customer_id", id)
      .order("created_at", { ascending: false })
      .limit(100),
  ]);

  if (!customer) notFound();

  const loyalty = {
    ...DEFAULT_LOYALTY_SETTINGS,
    ...(business.loyalty_settings ?? {}),
  };

  return (
    <CustomerDetailClient
      initialCustomer={customer as Customer}
      sales={(sales ?? []) as Sale[]}
      initialDebtLogs={(debtLogs ?? []) as CustomerDebtLog[]}
      businessName={business.name}
      businessTimezone={business.timezone || "Asia/Jakarta"}
      canManage={canManageCustomers(ctx.role)}
      loyaltyEnabled={loyalty.enabled}
      pointValue={loyalty.point_value}
      amountPerPoint={loyalty.amount_per_point}
    />
  );
}
