import { NextResponse } from "next/server";
import { z } from "zod";
import { createClient, isSupabaseConfigured } from "@/lib/supabase/server";
import { ACTIVE_BUSINESS_COOKIE } from "@/lib/business-context";
import { isHttpsRequest } from "@/lib/security";

const switchSchema = z.object({
  businessId: z.string().uuid("ID bisnis tidak valid"),
});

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
  const parsed = switchSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "ID bisnis tidak valid" }, { status: 400 });
  }

  // Verify user actually belongs to target business
  const { data: membership } = await supabase
    .from("business_members")
    .select("business_id, role")
    .eq("user_id", user.id)
    .eq("business_id", parsed.data.businessId)
    .maybeSingle();

  if (!membership) {
    return NextResponse.json(
      { error: "Akses ditolak ke bisnis tersebut" },
      { status: 403 }
    );
  }

  const response = NextResponse.json({ ok: true, businessId: parsed.data.businessId });
  response.cookies.set(ACTIVE_BUSINESS_COOKIE, parsed.data.businessId, {
    httpOnly: true,
    sameSite: "lax",
    secure: isHttpsRequest(request),
    path: "/",
    maxAge: 60 * 60 * 24 * 30,
  });

  return response;
}
