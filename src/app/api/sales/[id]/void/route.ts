import { NextResponse } from "next/server";
import { requireApiBusinessContext } from "@/lib/api-auth";
import { toUserErrorMessage } from "@/lib/error-messages";
import { checkRateLimit } from "@/lib/rate-limit";
import { getClientIp, isUuid } from "@/lib/security";
import { voidSaleSchema } from "@/lib/validators";

export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const rl = checkRateLimit(`void:${getClientIp(request)}`, 30, 60_000);
  if (!rl.allowed) {
    return NextResponse.json(
      { error: "Terlalu banyak permintaan pembatalan. Silakan tunggu sebentar." },
      { status: 429 }
    );
  }

  const ctx = await requireApiBusinessContext(["owner", "admin", "manager"]);
  if ("error" in ctx) return ctx.error;

  const { id } = await params;
  if (!isUuid(id)) {
    return NextResponse.json({ error: "ID transaksi tidak valid" }, { status: 400 });
  }

  const body = await request.json().catch(() => null);
  const parsed = voidSaleSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Alasan pembatalan wajib diisi." },
      { status: 400 }
    );
  }

  // Restores product, variant, BOM ingredients, reverses loyalty points,
  // records void metadata and audit log inside one atomic transaction.
  const { data, error } = await ctx.supabase.rpc("void_sale_atomic", {
    p_business_id: ctx.businessId,
    p_sale_id: id,
    p_reason: parsed.data.reason,
  });

  if (error || !data) {
    return NextResponse.json(
      { error: toUserErrorMessage(error, "Gagal membatalkan transaksi.") },
      { status: 400 }
    );
  }

  return NextResponse.json({ sale: data });
}
