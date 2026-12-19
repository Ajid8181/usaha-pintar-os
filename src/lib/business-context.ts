import { cache } from "react";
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

const loadBusinessContext = cache(
  async (requireBusiness: boolean): Promise<ActiveBusinessContext> => {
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

    const [{ data: profileData, error: profileError }, { data: memberRows, error: memberError }] =
      await Promise.all([
        supabase.from("profiles").select("*").eq("id", user.id).maybeSingle(),
        supabase
          .from("business_members")
          .select("business_id, role")
          .eq("user_id", user.id)
          .order("created_at", { ascending: true }),
      ]);

    if (profileError) {
      console.error("[business-context] profileError:", profileError.message);
    }

    if (memberError) {
      console.error("[business-context] memberError:", memberError.message);
      if (requireBusiness) {
        redirect(`/onboarding?error=${encodeURIComponent(`Gagal memuat keanggotaan bisnis: ${memberError.message}`)}`);
      }
    }

    const businessIds = (memberRows ?? []).map((m) => m.business_id as string);
    const { data: businessRows, error: businessError } =
      businessIds.length > 0
        ? await supabase.from("businesses").select("*").in("id", businessIds)
        : { data: [], error: null };

    if (businessError) {
      console.error("[business-context] businessError:", businessError.message);
      if (requireBusiness) {
        redirect(`/onboarding?error=${encodeURIComponent(`Gagal memuat data bisnis: ${businessError.message}`)}`);
      }
    }

    const businessMap = new Map(
      ((businessRows ?? []) as Business[]).map((b) => [b.id, b])
    );

    const memberships: BusinessMembershipWithBusiness[] = (memberRows ?? [])
      .map((m) => {
        const biz = businessMap.get(m.business_id as string);
        if (!biz) return null;
        return {
          business_id: m.business_id as string,
          role: m.role as BusinessRole,
          businesses: biz,
        };
      })
      .filter((m): m is BusinessMembershipWithBusiness => m !== null);

    if (requireBusiness && (memberRows?.length ?? 0) > 0 && memberships.length === 0) {
      console.error("[business-context] memberships found in business_members but businesses query returned empty", {
        userId: user.id,
        businessIds,
      });
      redirect(
        `/onboarding?error=${encodeURIComponent(
          "Bisnis ditemukan di akun Anda tetapi data bisnis tidak dapat dibaca (periksa RLS policy tabel businesses di Supabase)."
        )}`
      );
    }

    const cookieStore = await cookies();
    const requestedBusinessId = cookieStore.get(ACTIVE_BUSINESS_COOKIE)?.value;

    // Validate requestedBusinessId against user's actual memberships (prevents cross-tenant cookie spoofing)
    const activeMembership =
      memberships.find((m) => m.business_id === requestedBusinessId) ??
      memberships[0] ??
      null;

    if (requireBusiness && !activeMembership) {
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
);

export async function getActiveBusinessContext(
  options: { requireBusiness?: boolean } = { requireBusiness: true }
): Promise<ActiveBusinessContext> {
  return loadBusinessContext(options.requireBusiness ?? true);
}
