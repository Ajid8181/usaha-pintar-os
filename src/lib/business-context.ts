import { cache } from "react";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { toUserErrorMessage } from "@/lib/error-messages";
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
        supabase
          .from("profiles")
          .select("id, full_name, email, phone, avatar_url, created_at, updated_at")
          .eq("id", user.id)
          .maybeSingle(),
        supabase
          .from("business_members")
          .select("business_id, role")
          .eq("user_id", user.id)
          .order("created_at", { ascending: true }),
      ]);

    if (profileError) {
      console.error("[business-context] profileError:", profileError.message);
    }

    let profile = (profileData as Profile | null) ?? null;

    // Auto-create missing profile row silently for legacy users
    if (!profile && !profileError) {
      const metaName =
        typeof user.user_metadata?.full_name === "string"
          ? user.user_metadata.full_name.trim()
          : "";
      const defaultName = metaName || (user.email ? user.email.split("@")[0] : "Pengguna");
      const metaPhone =
        typeof user.user_metadata?.phone === "string" ? user.user_metadata.phone.trim() : "";

      const { data: createdProfile, error: upsertError } = await supabase
        .from("profiles")
        .upsert(
          {
            id: user.id,
            full_name: defaultName,
            email: user.email ?? "",
            phone: metaPhone,
          },
          { onConflict: "id" }
        )
        .select("id, full_name, email, phone, avatar_url, created_at, updated_at")
        .maybeSingle();

      if (upsertError) {
        console.error("[business-context] auto-create profile failed:", upsertError.message);
      } else {
        profile = (createdProfile as Profile | null) ?? null;
      }
    }

    if (memberError) {
      const friendly = toUserErrorMessage(
        memberError,
        "Gagal memuat keanggotaan usaha Anda. Silakan coba lagi."
      );
      if (requireBusiness) {
        redirect(`/onboarding?error=${encodeURIComponent(friendly)}`);
      }
    }

    const businessIds = (memberRows ?? []).map((m) => m.business_id as string);
    const { data: businessRows, error: businessError } =
      businessIds.length > 0
        ? await supabase.from("businesses").select("*").in("id", businessIds)
        : { data: [], error: null };

    if (businessError) {
      const friendly = toUserErrorMessage(
        businessError,
        "Gagal memuat data usaha Anda. Silakan coba lagi."
      );
      if (requireBusiness) {
        redirect(`/onboarding?error=${encodeURIComponent(friendly)}`);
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
      console.error("[business-context] memberships exist but businesses returned empty", {
        userId: user.id,
        businessIds,
      });
      redirect(
        `/onboarding?error=${encodeURIComponent(
          "Usaha ditemukan di akun Anda tetapi datanya belum bisa dibaca. Silakan coba lagi sebentar."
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
      profile,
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
