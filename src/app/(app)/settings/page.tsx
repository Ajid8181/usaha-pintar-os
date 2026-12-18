import { getActiveBusinessContext } from "@/lib/business-context";
import { canManageBusiness, canManageMembers } from "@/lib/rbac";
import { createClient } from "@/lib/supabase/server";
import { SettingsManager } from "@/components/settings-manager";
import type { BusinessMember } from "@/types/database";

export default async function SettingsPage() {
  const ctx = await getActiveBusinessContext({ requireBusiness: true });
  const supabase = await createClient();

  const { data: members } = await supabase
    .from("business_members")
    .select("*, profiles(id, full_name, email, phone)")
    .eq("business_id", ctx.activeBusiness!.id)
    .order("created_at", { ascending: true });

  return (
    <SettingsManager
      profile={ctx.profile}
      userEmail={ctx.user.email}
      business={ctx.activeBusiness!}
      role={ctx.role!}
      initialMembers={(members ?? []) as BusinessMember[]}
      canManageBusiness={canManageBusiness(ctx.role)}
      canManageMembers={canManageMembers(ctx.role)}
    />
  );
}
