import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { recordAuditLog } from "@/lib/audit";
import { toUserErrorMessage } from "@/lib/error-messages";
import { isHttpsRequest, isUuid } from "@/lib/security";
import { businessSchema } from "@/lib/validators";
import { ACTIVE_BUSINESS_COOKIE } from "@/lib/business-context";

export async function POST(request: Request) {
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

  const { data, error } = await supabase
    .from("businesses")
    .update({
      name: parsed.data.name,
      category: parsed.data.category,
      address: parsed.data.address,
      phone: parsed.data.phone,
    })
    .eq("id", businessId)
    .select()
    .maybeSingle();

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
