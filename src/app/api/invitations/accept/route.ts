import { NextResponse } from "next/server";
import { z } from "zod";
import { ACTIVE_BUSINESS_COOKIE } from "@/lib/business-context";
import { toUserErrorMessage } from "@/lib/error-messages";
import { checkRateLimit } from "@/lib/rate-limit";
import { getClientIp, isHttpsRequest } from "@/lib/security";
import { createClient, isSupabaseConfigured } from "@/lib/supabase/server";

const acceptSchema = z.object({
  token: z.string().trim().min(10, "Tautan undangan tidak valid."),
});

export async function POST(request: Request) {
  if (!isSupabaseConfigured()) {
    return NextResponse.json({ error: "Layanan database belum dikonfigurasi." }, { status: 503 });
  }

  const rl = checkRateLimit(`invite-accept:${getClientIp(request)}`, 15, 60_000);
  if (!rl.allowed) {
    return NextResponse.json(
      { error: "Terlalu banyak percobaan menerima undangan. Silakan tunggu sebentar." },
      { status: 429 }
    );
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json(
      { error: "Silakan masuk atau daftar terlebih dahulu untuk menerima undangan." },
      { status: 401 }
    );
  }

  const body = await request.json().catch(() => null);
  const parsed = acceptSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Tautan undangan tidak valid." }, { status: 400 });
  }

  const { data, error } = await supabase.rpc("accept_business_invitation", {
    p_token: parsed.data.token,
  });

  if (error || !data) {
    return NextResponse.json(
      { error: toUserErrorMessage(error, "Undangan tidak valid, sudah dibatalkan, atau kedaluwarsa.") },
      { status: 400 }
    );
  }

  const response = NextResponse.json({ ok: true, member: data });
  if (data.business_id) {
    response.cookies.set(ACTIVE_BUSINESS_COOKIE, data.business_id, {
      httpOnly: true,
      sameSite: "lax",
      secure: isHttpsRequest(request),
      path: "/",
      maxAge: 60 * 60 * 24 * 30,
    });
  }
  return response;
}
