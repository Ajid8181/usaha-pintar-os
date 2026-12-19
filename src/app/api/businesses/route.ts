import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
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
      { error: error?.message ?? "Gagal membuat bisnis" },
      { status: 400 }
    );
  }

  const isHttps =
    request.headers.get("x-forwarded-proto") === "https" ||
    request.url.startsWith("https://");

  const response = NextResponse.json({ business: data }, { status: 201 });
  response.cookies.set(ACTIVE_BUSINESS_COOKIE, data.id, {
    httpOnly: true,
    sameSite: "lax",
    secure: isHttps,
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
  if (typeof businessId !== "string") {
    return NextResponse.json({ error: "ID bisnis wajib diisi" }, { status: 400 });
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
    .single();

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 403 });
  }

  return NextResponse.json({ business: data });
}
