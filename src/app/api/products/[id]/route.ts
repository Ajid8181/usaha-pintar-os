import { NextResponse } from "next/server";
import { requireApiBusinessContext } from "@/lib/api-auth";
import { recordAuditLog } from "@/lib/audit";
import { toUserErrorMessage } from "@/lib/error-messages";
import { isUuid } from "@/lib/security";
import { productSchema } from "@/lib/validators";

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const ctx = await requireApiBusinessContext(["owner", "admin", "manager"]);
  if ("error" in ctx) return ctx.error;

  const { id } = await params;
  if (!isUuid(id)) {
    return NextResponse.json({ error: "ID produk tidak valid" }, { status: 400 });
  }

  const body = await request.json().catch(() => null);
  const parsed = productSchema.partial().safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Data produk tidak valid" },
      { status: 400 }
    );
  }

  // Prevent direct stock overwrite through product edit; stock changes go through /api/stock
  const { stock: _ignoredStock, ...safeUpdate } = parsed.data;
  void _ignoredStock;

  const { data: before } = await ctx.supabase
    .from("products")
    .select("cost_price, sell_price, name")
    .eq("id", id)
    .eq("business_id", ctx.businessId)
    .maybeSingle();

  const { data, error } = await ctx.supabase
    .from("products")
    .update(safeUpdate)
    .eq("id", id)
    .eq("business_id", ctx.businessId)
    .select()
    .maybeSingle();

  if (error || !data) {
    return NextResponse.json(
      { error: toUserErrorMessage(error, "Produk tidak ditemukan.") },
      { status: 404 }
    );
  }

  const priceChanged =
    before &&
    ((safeUpdate.cost_price !== undefined && Number(before.cost_price) !== Number(safeUpdate.cost_price)) ||
      (safeUpdate.sell_price !== undefined && Number(before.sell_price) !== Number(safeUpdate.sell_price)));

  if (priceChanged) {
    await recordAuditLog(ctx.supabase, {
      businessId: ctx.businessId,
      actorId: ctx.user.id,
      action: "product.price_change",
      entityType: "products",
      entityId: id,
      metadata: {
        name: data.name,
        old_cost_price: before.cost_price,
        new_cost_price: data.cost_price,
        old_sell_price: before.sell_price,
        new_sell_price: data.sell_price,
      },
    });
  }

  return NextResponse.json({ product: data });
}

export async function DELETE(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const ctx = await requireApiBusinessContext(["owner", "admin", "manager"]);
  if ("error" in ctx) return ctx.error;

  const { id } = await params;
  if (!isUuid(id)) {
    return NextResponse.json({ error: "ID produk tidak valid" }, { status: 400 });
  }

  const { error } = await ctx.supabase
    .from("products")
    .delete()
    .eq("id", id)
    .eq("business_id", ctx.businessId);

  if (error) {
    return NextResponse.json(
      { error: toUserErrorMessage(error, "Gagal menghapus produk.") },
      { status: 400 }
    );
  }

  await recordAuditLog(ctx.supabase, {
    businessId: ctx.businessId,
    actorId: ctx.user.id,
    action: "product.delete",
    entityType: "products",
    entityId: id,
  });

  return NextResponse.json({ ok: true });
}
