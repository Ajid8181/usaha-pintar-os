import { NextResponse } from "next/server";
import { createClient, isSupabaseConfigured } from "@/lib/supabase/server";
import { recordAuditLog } from "@/lib/audit";
import { toUserErrorMessage } from "@/lib/error-messages";
import { isHttpsRequest, isUuid } from "@/lib/security";
import { businessSchema } from "@/lib/validators";
import { ACTIVE_BUSINESS_COOKIE } from "@/lib/business-context";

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

  const body = await request.json().catch(() => null);
  const parsed = businessSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Data bisnis tidak valid" },
      { status: 400 }
    );
  }

  const { data, error } = await supabase.rpc("create_business_with_owner", {
    p_name: parsed.data.name,
    p_category: parsed.data.category,
    p_address: parsed.data.address,
    p_phone: parsed.data.phone,
  });

  if (error || !data) {
    return NextResponse.json(
      { error: toUserErrorMessage(error, "Gagal membuat usaha. Silakan coba lagi.") },
      { status: 400 }
    );
  }

  const response = NextResponse.json({ business: data }, { status: 201 });
  response.cookies.set(ACTIVE_BUSINESS_COOKIE, data.id, {
    httpOnly: true,
    sameSite: "lax",
    secure: isHttpsRequest(request),
    path: "/",
    maxAge: 60 * 60 * 24 * 30,
  });

  return response;
}

export async function PATCH(request: Request) {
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

  const body = await request.json().catch(() => null);
  const businessId = body?.id;
  if (!isUuid(businessId)) {
    return NextResponse.json({ error: "ID bisnis tidak valid" }, { status: 400 });
  }

  // Explicit server-side RBAC check before updating (defense-in-depth alongside RLS)
  const { data: membership } = await supabase
    .from("business_members")
    .select("role")
    .eq("business_id", businessId)
    .eq("user_id", user.id)
    .maybeSingle();

  if (!membership || !["owner", "admin"].includes(membership.role as string)) {
    return NextResponse.json(
      { error: "Hanya Pemilik atau Admin yang dapat mengubah profil bisnis." },
      { status: 403 }
    );
  }

  const parsed = businessSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Data bisnis tidak valid" },
      { status: 400 }
    );
  }

  const updatePayload: Record<string, unknown> = {
    name: parsed.data.name,
    category: parsed.data.category,
    address: parsed.data.address,
    phone: parsed.data.phone,
  };
  if (parsed.data.logo_url !== undefined) updatePayload.logo_url = parsed.data.logo_url;
  if (parsed.data.timezone !== undefined) updatePayload.timezone = parsed.data.timezone;
  if (parsed.data.operating_hours !== undefined)
    updatePayload.operating_hours = parsed.data.operating_hours;
  if (parsed.data.receipt_settings !== undefined)
    updatePayload.receipt_settings = parsed.data.receipt_settings;
  if (parsed.data.tax_enabled !== undefined) updatePayload.tax_enabled = parsed.data.tax_enabled;
  if (parsed.data.tax_label !== undefined) updatePayload.tax_label = parsed.data.tax_label;
  if (parsed.data.tax_percent !== undefined) updatePayload.tax_percent = parsed.data.tax_percent;
  if (parsed.data.low_stock_threshold !== undefined)
    updatePayload.low_stock_threshold = parsed.data.low_stock_threshold;
  if (parsed.data.payment_settings !== undefined)
    updatePayload.payment_settings = parsed.data.payment_settings;
  if (parsed.data.loyalty_settings !== undefined)
    updatePayload.loyalty_settings = parsed.data.loyalty_settings;

  let { data, error } = await supabase
    .from("businesses")
    .update(updatePayload)
    .eq("id", businessId)
    .select()
    .maybeSingle();

  // Graceful fallback if Session 2 SQL migration has not yet been applied
  if (
    error &&
    /column .* does not exist/i.test(error.message ?? "")
  ) {
    const legacyUpdate = {
      name: parsed.data.name,
      category: parsed.data.category,
      address: parsed.data.address,
      phone: parsed.data.phone,
    };
    const retry = await supabase
      .from("businesses")
      .update(legacyUpdate)
      .eq("id", businessId)
      .select()
      .maybeSingle();
    data = retry.data;
    error = retry.error;
  }

  if (error || !data) {
    return NextResponse.json(
      { error: toUserErrorMessage(error, "Gagal memperbarui profil usaha. Silakan coba lagi.") },
      { status: error ? 403 : 404 }
    );
  }

  await recordAuditLog(supabase, {
    businessId,
    actorId: user.id,
    action: "business.update",
    entityType: "businesses",
    entityId: businessId,
    metadata: { name: data.name, category: data.category },
  });

  return NextResponse.json({ business: data });
}

export async function DELETE(request: Request) {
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

  const body = await request.json().catch(() => null);
  const businessId = body?.id;
  const confirmName = typeof body?.confirmName === "string" ? body.confirmName.trim() : "";

  if (!isUuid(businessId)) {
    return NextResponse.json({ error: "ID usaha tidak valid." }, { status: 400 });
  }

  const { data: membership } = await supabase
    .from("business_members")
    .select("role")
    .eq("business_id", businessId)
    .eq("user_id", user.id)
    .maybeSingle();

  if (!membership || membership.role !== "owner") {
    return NextResponse.json(
      { error: "Hanya Pemilik yang dapat menghapus usaha." },
      { status: 403 }
    );
  }

  const { data: business } = await supabase
    .from("businesses")
    .select("id, name")
    .eq("id", businessId)
    .maybeSingle();

  if (!business) {
    return NextResponse.json({ error: "Usaha tidak ditemukan." }, { status: 404 });
  }

  if (confirmName.toLowerCase() !== business.name.trim().toLowerCase()) {
    return NextResponse.json(
      { error: "Konfirmasi nama usaha tidak sesuai." },
      { status: 400 }
    );
  }

  const { error } = await supabase.from("businesses").delete().eq("id", businessId);
  if (error) {
    return NextResponse.json(
      { error: toUserErrorMessage(error, "Gagal menghapus usaha.") },
      { status: 400 }
    );
  }

  const response = NextResponse.json({ ok: true });
  response.cookies.delete(ACTIVE_BUSINESS_COOKIE);
  return response;
}
