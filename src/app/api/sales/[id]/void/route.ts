import { NextResponse } from "next/server";
import { requireApiBusinessContext } from "@/lib/api-auth";
import { recordAuditLog } from "@/lib/audit";
import { toUserErrorMessage } from "@/lib/error-messages";
import { isUuid } from "@/lib/security";
import { voidSaleSchema } from "@/lib/validators";

export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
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

  const reason = parsed.data.reason;

  const { data, error } = await ctx.supabase.rpc("void_sale_atomic", {
    p_business_id: ctx.businessId,
    p_sale_id: id,
  });

  if (error) {
    return NextResponse.json(
      { error: toUserErrorMessage(error, "Gagal membatalkan transaksi.") },
      { status: 400 }
    );
  }

  const voidedAt = new Date().toISOString();
  // Persist void metadata (gracefully ignore if migration columns not applied yet)
  await ctx.supabase
    .from("sales")
    .update({
      void_reason: reason,
      voided_by: ctx.user.id,
      voided_at: voidedAt,
    })
    .eq("id", id)
    .eq("business_id", ctx.businessId);

  await recordAuditLog(ctx.supabase, {
    businessId: ctx.businessId,
    actorId: ctx.user.id,
    action: "sale.void",
    entityType: "sales",
    entityId: id,
    metadata: {
      invoice_number: data?.invoice_number ?? null,
      reason,
      voided_at: voidedAt,
    },
  });

  return NextResponse.json({
    sale: {
      ...data,
      void_reason: reason,
      voided_by: ctx.user.id,
      voided_at: voidedAt,
    },
  });
}
