import { NextResponse } from "next/server";
import { requireApiBusinessContext } from "@/lib/api-auth";
import { recordAuditLog } from "@/lib/audit";
import { toUserErrorMessage } from "@/lib/error-messages";
import { isUuid } from "@/lib/security";

export async function POST(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const ctx = await requireApiBusinessContext(["owner", "admin", "manager"]);
  if ("error" in ctx) return ctx.error;

  const { id } = await params;
  if (!isUuid(id)) {
    return NextResponse.json({ error: "ID transaksi tidak valid" }, { status: 400 });
  }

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

  await recordAuditLog(ctx.supabase, {
    businessId: ctx.businessId,
    actorId: ctx.user.id,
    action: "sale.void",
    entityType: "sales",
    entityId: id,
    metadata: { invoice_number: data?.invoice_number ?? null },
  });

  return NextResponse.json({ sale: data });
}
