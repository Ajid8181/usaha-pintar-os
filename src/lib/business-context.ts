import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { createClient, isSupabaseConfigured } from "@/lib/supabase/server";
import type {
  Business,
  BusinessMembershipWithBusiness,
  BusinessRole,
  Profile,
} from "@/types/database";

export const ACTIVE_BUSINESS_COOKIE = "upos_active_business_id";

export interface ActiveBusinessContext {
  user: {
    id: string;
    email: string;
  };
  profile: Profile | null;
  memberships: BusinessMembershipWithBusiness[];
  activeBusiness: Business | null;
  role: BusinessRole | null;
}

export async function getActiveBusinessContext(
  options: { requireBusiness?: boolean } = { requireBusiness: true }
): Promise<ActiveBusinessContext> {
  if (!isSupabaseConfigured()) {
    redirect("/login?error=supabase_unconfigured");
  }

  const supabase = await createClient();
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    redirect("/login");
  }

  const [{ data: profileData }, { data: membershipData }] = await Promise.all([
    supabase.from("profiles").select("*").eq("id", user.id).maybeSingle(),
    supabase
      .from("business_members")
      .select("business_id, role, businesses(*)")
      .eq("user_id", user.id)
      .order("created_at", { ascending: true }),
  ]);

  const rawMemberships = (membershipData ?? []) as unknown as Array<{
    business_id: string;
    role: BusinessRole;
    businesses: Business | null;
  }>;

  const memberships: BusinessMembershipWithBusiness[] = rawMemberships
    .filter((m): m is { business_id: string; role: BusinessRole; businesses: Business } =>
      Boolean(m.businesses)
    )
    .map((m) => ({
      business_id: m.business_id,
      role: m.role,
      businesses: m.businesses,
    }));

  const cookieStore = await cookies();
  const requestedBusinessId = cookieStore.get(ACTIVE_BUSINESS_COOKIE)?.value;

  // Validate requestedBusinessId against user's actual memberships (prevents cross-tenant cookie spoofing)
  const activeMembership =
    memberships.find((m) => m.business_id === requestedBusinessId) ??
    memberships[0] ??
    null;

  if (options.requireBusiness && !activeMembership) {
    redirect("/onboarding");
  }

  return {
    user: {
      id: user.id,
      email: user.email ?? "",
    },
    profile: (profileData as Profile | null) ?? null,
    memberships,
    activeBusiness: activeMembership?.businesses ?? null,
    role: activeMembership?.role ?? null,
  };
}
