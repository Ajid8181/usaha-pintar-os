import { NextResponse } from "next/server";
import { requireApiBusinessContext } from "@/lib/api-auth";
import { toUserErrorMessage } from "@/lib/error-messages";
import { stockAdjustmentSchema } from "@/lib/validators";

export async function POST(request: Request) {
  const ctx = await requireApiBusinessContext(["owner", "admin", "manager"]);
  if ("error" in ctx) return ctx.error;

  const body = await request.json().catch(() => null);
  const parsed = stockAdjustmentSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Data penyesuaian stok tidak valid" },
      { status: 400 }
    );
  }

  const { data, error } = await ctx.supabase.rpc("adjust_stock_atomic", {
    p_business_id: ctx.businessId,
    p_product_id: parsed.data.product_id,
    p_type: parsed.data.type,
    p_quantity: parsed.data.quantity,
    p_note: parsed.data.note,
  });

  if (error) {
    return NextResponse.json(
      { error: toUserErrorMessage(error, "Gagal memperbarui stok barang.") },
      { status: 400 }
    );
  }

  return NextResponse.json({ product: data });
}
