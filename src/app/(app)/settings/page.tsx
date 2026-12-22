import { getActiveBusinessContext } from "@/lib/business-context";
import { canManageBusiness, canManageMembers } from "@/lib/rbac";
import { createClient } from "@/lib/supabase/server";
import { SettingsManager } from "@/components/settings-manager";
import type { BusinessMember, BusinessRole, Profile } from "@/types/database";

function displayNameFromEmail(email: string, fallback: string): string {
  if (!email || !email.includes("@")) return fallback;
  const local = email.split("@")[0]?.replace(/[._-]+/g, " ").trim();
  if (!local) return fallback;
  return local
    .split(" ")
    .filter(Boolean)
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(" ");
}

export default async function SettingsPage() {
  const ctx = await getActiveBusinessContext({ requireBusiness: true });
  const supabase = await createClient();
  const business = ctx.activeBusiness!;

  // Use flat queries instead of nested join because business_members.user_id
  // references auth.users(id), not public.profiles(id) directly.
  const { data: memberRows, error: memberError } = await supabase
    .from("business_members")
    .select("id, business_id, user_id, role, invited_by, created_at")
    .eq("business_id", business.id)
    .order("created_at", { ascending: true });

  if (memberError) {
    console.error("[settings] memberError:", memberError.message);
  }

  const userIds = Array.from(
    new Set((memberRows ?? []).map((m) => m.user_id as string).filter(Boolean))
  );

  const { data: profileRows, error: profilesError } =
    userIds.length > 0
      ? await supabase
          .from("profiles")
          .select("id, full_name, email, phone")
          .in("id", userIds)
      : { data: [], error: null };

  if (profilesError) {
    console.error("[settings] profilesError:", profilesError.message);
  }

  const profileMap = new Map(
    ((profileRows ?? []) as Pick<Profile, "id" | "full_name" | "email" | "phone">[]).map((p) => [
      p.id,
      p,
    ])
  );

  let members: BusinessMember[] = (memberRows ?? []).map((m) => {
    const uid = m.user_id as string;
    const role = m.role as BusinessRole;
    const found = profileMap.get(uid);
    const email = found?.email || (uid === ctx.user.id ? ctx.user.email : "");
    const fallbackLabel = role === "owner" ? "Pemilik" : "Anggota";
    const resolvedName =
      found?.full_name?.trim() ||
      (uid === ctx.user.id ? ctx.profile?.full_name?.trim() : "") ||
      displayNameFromEmail(email, fallbackLabel);

    return {
      id: m.id as string,
      business_id: m.business_id as string,
      user_id: uid,
      role,
      invited_by: (m.invited_by as string | null) ?? null,
      created_at: m.created_at as string,
      profiles: {
        id: uid,
        full_name: resolvedName,
        email,
        phone: found?.phone ?? (uid === ctx.user.id ? ctx.profile?.phone ?? "" : ""),
      },
    };
  });

  // Guarantee the current user (including Owner) is always visible
  if (!members.some((m) => m.user_id === ctx.user.id) && ctx.role) {
    members = [
      {
        id: `self-${ctx.user.id}`,
        business_id: business.id,
        user_id: ctx.user.id,
        role: ctx.role,
        invited_by: null,
        created_at: business.created_at,
        profiles: {
          id: ctx.user.id,
          full_name:
            ctx.profile?.full_name?.trim() ||
            displayNameFromEmail(ctx.user.email, "Pemilik"),
          email: ctx.user.email,
          phone: ctx.profile?.phone ?? "",
        },
      },
      ...members,
    ];
  }

  return (
    <SettingsManager
      key={`${business.id}-${ctx.role}`}
      profile={ctx.profile}
      currentUserId={ctx.user.id}
      userEmail={ctx.user.email}
      business={business}
      role={ctx.role!}
      initialMembers={members}
      canManageBusiness={canManageBusiness(ctx.role)}
      canManageMembers={canManageMembers(ctx.role)}
    />
  );
}
