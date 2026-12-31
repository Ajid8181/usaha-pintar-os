import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { toUserErrorMessage } from "@/lib/error-messages";
import { createClient, isSupabaseConfigured } from "@/lib/supabase/server";
import { ACTIVE_BUSINESS_COOKIE } from "@/lib/business-context";
import type { BusinessRole } from "@/types/database";

export async function requireApiBusinessContext(allowedRoles?: BusinessRole[]) {
  if (!isSupabaseConfigured()) {
    return {
      error: NextResponse.json(
        { error: "Layanan database belum dikonfigurasi." },
        { status: 503 }
      ),
    };
  }

  const supabase = await createClient();
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    return {
      error: NextResponse.json({ error: "Sesi berakhir. Silakan login kembali." }, { status: 401 }),
    };
  }

  const cookieStore = await cookies();
  const requestedBusinessId = cookieStore.get(ACTIVE_BUSINESS_COOKIE)?.value;

  const { data: memberships, error: memberError } = await supabase
    .from("business_members")
    .select("business_id, role")
    .eq("user_id", user.id)
    .order("created_at", { ascending: true });

  if (memberError) {
    return {
      error: NextResponse.json(
        { error: toUserErrorMessage(memberError, "Gagal memuat keanggotaan usaha.") },
        { status: 500 }
      ),
    };
  }

  const active =
    memberships?.find((m) => m.business_id === requestedBusinessId) ??
    memberships?.[0] ??
    null;

  if (!active) {
    return {
      error: NextResponse.json({ error: "Anda belum tergabung di bisnis mana pun." }, { status: 403 }),
    };
  }

  const role = active.role as BusinessRole;
  if (allowedRoles && !allowedRoles.includes(role)) {
    return {
      error: NextResponse.json(
        { error: "Anda tidak memiliki izin untuk melakukan tindakan ini." },
        { status: 403 }
      ),
    };
  }

  return {
    supabase,
    user,
    businessId: active.business_id as string,
    role,
  };
}
