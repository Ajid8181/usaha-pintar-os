import { getActiveBusinessContext } from "@/lib/business-context";
import { canDeleteCustomers, canManageCustomers } from "@/lib/rbac";
import { createClient } from "@/lib/supabase/server";
import { CustomersManager } from "@/components/customers-manager";
import type { Customer } from "@/types/database";

export default async function CustomersPage() {
  const ctx = await getActiveBusinessContext({ requireBusiness: true });
  const supabase = await createClient();

  const { data } = await supabase
    .from("customers")
    .select("*")
    .eq("business_id", ctx.activeBusiness!.id)
    .order("created_at", { ascending: false });

  return (
    <CustomersManager
      initialCustomers={(data ?? []) as Customer[]}
      canAddEdit={canManageCustomers(ctx.role)}
      canDelete={canDeleteCustomers(ctx.role)}
    />
  );
}
