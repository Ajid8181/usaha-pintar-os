import { NextResponse } from "next/server";
import { requireApiBusinessContext } from "@/lib/api-auth";
import { toUserErrorMessage } from "@/lib/error-messages";
import { isUuid } from "@/lib/security";

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const ctx = await requireApiBusinessContext();
  if ("error" in ctx) return ctx.error;

  const { id } = await params;
  if (!isUuid(id)) {
    return NextResponse.json({ error: "ID transaksi tidak valid." }, { status: 400 });
  }

  const { data, error } = await ctx.supabase
    .from("sale_items")
    .select("id, product_id, product_name, quantity, unit_price, subtotal")
    .eq("business_id", ctx.businessId)
    .eq("sale_id", id)
    .order("id", { ascending: true });

  if (error) {
    return NextResponse.json(
      { error: toUserErrorMessage(error, "Gagal memuat rincian item transaksi.") },
      { status: 500 }
    );
  }

  return NextResponse.json({ items: data ?? [] });
}
