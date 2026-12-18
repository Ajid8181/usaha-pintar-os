import { NextResponse } from "next/server";
import { requireApiBusinessContext } from "@/lib/api-auth";
import { productSchema } from "@/lib/validators";

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const ctx = await requireApiBusinessContext(["owner", "admin", "manager"]);
  if ("error" in ctx) return ctx.error;

  const { id } = await params;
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

  const { data, error } = await ctx.supabase
    .from("products")
    .update(safeUpdate)
    .eq("id", id)
    .eq("business_id", ctx.businessId)
    .select()
    .single();

  if (error || !data) {
    return NextResponse.json(
      { error: error?.message ?? "Produk tidak ditemukan" },
      { status: 404 }
    );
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

  const { error } = await ctx.supabase
    .from("products")
    .delete()
    .eq("id", id)
    .eq("business_id", ctx.businessId);

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 400 });
  }

  return NextResponse.json({ ok: true });
}
