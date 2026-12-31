import { NextResponse } from "next/server";
import { z } from "zod";
import { requireApiBusinessContext } from "@/lib/api-auth";
import { toUserErrorMessage } from "@/lib/error-messages";
import { checkRateLimit } from "@/lib/rate-limit";
import { getClientIp } from "@/lib/security";

const transferSchema = z.object({
  targetMemberId: z.string().uuid("Pilih anggota tujuan yang valid."),
  confirmBusinessName: z.string().trim().min(1, "Ketik nama usaha untuk konfirmasi."),
});

export async function POST(request: Request) {
  const rl = checkRateLimit(`biz-transfer:${getClientIp(request)}`, 5, 60_000);
  if (!rl.allowed) {
    return NextResponse.json(
      { error: "Terlalu banyak percobaan transfer kepemilikan. Silakan tunggu sebentar." },
      { status: 429 }
    );
  }

  const ctx = await requireApiBusinessContext(["owner"]);
  if ("error" in ctx) return ctx.error;

  const body = await request.json().catch(() => null);
  const parsed = transferSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Data transfer kepemilikan tidak valid." },
      { status: 400 }
    );
  }

  const { error } = await ctx.supabase.rpc("transfer_business_ownership", {
    p_business_id: ctx.businessId,
    p_target_member_id: parsed.data.targetMemberId,
    p_confirm_name: parsed.data.confirmBusinessName,
  });

  if (error) {
    return NextResponse.json(
      { error: toUserErrorMessage(error, "Gagal mentransfer kepemilikan usaha.") },
      { status: 400 }
    );
  }

  return NextResponse.json({ ok: true });
}
