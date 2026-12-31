import { NextResponse } from "next/server";
import { toUserErrorMessage } from "@/lib/error-messages";
import { createClient, isSupabaseConfigured } from "@/lib/supabase/server";
import { profileSchema } from "@/lib/validators";

export async function PATCH(request: Request) {
  if (!isSupabaseConfigured()) {
    return NextResponse.json({ error: "Layanan database belum dikonfigurasi." }, { status: 503 });
  }
  const supabase = await createClient();
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    return NextResponse.json(
      { error: "Sesi login Anda berakhir. Silakan masuk kembali." },
      { status: 401 }
    );
  }

  const body = await request.json().catch(() => null);
  const parsed = profileSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Data profil tidak valid" },
      { status: 400 }
    );
  }

  // Idempotent upsert: works safely whether the profile row exists or not,
  // and handles double-click saves without PGRST116 or duplicate rows.
  const upsertPayload: Record<string, unknown> = {
    id: user.id,
    email: user.email ?? "",
    full_name: parsed.data.full_name,
    phone: parsed.data.phone,
  };
  if (parsed.data.avatar_url !== undefined) {
    upsertPayload.avatar_url = parsed.data.avatar_url;
  }

  const { data, error } = await supabase
    .from("profiles")
    .upsert(upsertPayload, { onConflict: "id" })
    .select("id, full_name, email, phone, avatar_url, created_at, updated_at")
    .maybeSingle();

  if (error || !data) {
    return NextResponse.json(
      {
        error: toUserErrorMessage(
          error,
          "Gagal menyimpan profil akun Anda. Silakan coba lagi."
        ),
      },
      { status: 400 }
    );
  }

  return NextResponse.json({ profile: data });
}
