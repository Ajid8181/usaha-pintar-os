import { NextResponse } from "next/server";
import { toUserErrorMessage } from "@/lib/error-messages";
import { createClient, isSupabaseConfigured } from "@/lib/supabase/server";

export async function GET() {
  if (!isSupabaseConfigured()) {
    return NextResponse.json({ error: "Layanan database belum dikonfigurasi." }, { status: 503 });
  }
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { data, error } = await supabase
    .from("account_deletion_requests")
    .select("id, status, reason, scheduled_for, created_at")
    .eq("user_id", user.id)
    .eq("status", "pending")
    .maybeSingle();

  if (error) {
    if (/does not exist/i.test(error.message ?? "")) {
      return NextResponse.json({ request: null });
    }
    return NextResponse.json(
      { error: toUserErrorMessage(error, "Gagal memeriksa status penghapusan akun.") },
      { status: 500 }
    );
  }

  return NextResponse.json({ request: data ?? null });
}

export async function POST(request: Request) {
  if (!isSupabaseConfigured()) {
    return NextResponse.json({ error: "Layanan database belum dikonfigurasi." }, { status: 503 });
  }
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = await request.json().catch(() => ({}));
  const reason = typeof body?.reason === "string" ? body.reason.trim().slice(0, 300) : "";
  const confirmText = typeof body?.confirmText === "string" ? body.confirmText.trim() : "";

  if (confirmText.toUpperCase() !== "HAPUS AKUN") {
    return NextResponse.json(
      { error: 'Ketik "HAPUS AKUN" untuk mengonfirmasi permintaan penghapusan.' },
      { status: 400 }
    );
  }

  const scheduledFor = new Date(Date.now() + 14 * 24 * 60 * 60 * 1000).toISOString();
  const { data, error } = await supabase
    .from("account_deletion_requests")
    .upsert(
      {
        user_id: user.id,
        reason,
        status: "pending",
        scheduled_for: scheduledFor,
      },
      { onConflict: "user_id" }
    )
    .select("id, status, reason, scheduled_for, created_at")
    .maybeSingle();

  if (error || !data) {
    return NextResponse.json(
      { error: toUserErrorMessage(error, "Gagal mengajukan penghapusan akun.") },
      { status: 400 }
    );
  }

  return NextResponse.json({ request: data }, { status: 201 });
}

export async function DELETE() {
  if (!isSupabaseConfigured()) {
    return NextResponse.json({ error: "Layanan database belum dikonfigurasi." }, { status: 503 });
  }
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { error } = await supabase
    .from("account_deletion_requests")
    .update({ status: "cancelled" })
    .eq("user_id", user.id);

  if (error) {
    return NextResponse.json(
      { error: toUserErrorMessage(error, "Gagal membatalkan permintaan penghapusan akun.") },
      { status: 400 }
    );
  }

  return NextResponse.json({ ok: true });
}
