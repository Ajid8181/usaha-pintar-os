import { NextResponse } from "next/server";
import { requireApiBusinessContext } from "@/lib/api-auth";
import { toUserErrorMessage } from "@/lib/error-messages";
import { isUuid } from "@/lib/security";
import { recipeSchema } from "@/lib/validators";

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const ctx = await requireApiBusinessContext();
  if ("error" in ctx) return ctx.error;

  const { id } = await params;
  if (!isUuid(id)) {
    return NextResponse.json({ error: "ID produk tidak valid." }, { status: 400 });
  }

  const { data, error } = await ctx.supabase
    .from("product_recipes")
    .select("id, ingredient_id, quantity, ingredient:products!product_recipes_ingredient_id_fkey(id, name, unit, cost_price, stock)")
    .eq("business_id", ctx.businessId)
    .eq("product_id", id);

  if (error) {
    return NextResponse.json(
      { error: toUserErrorMessage(error, "Gagal memuat resep produk.") },
      { status: 400 }
    );
  }

  return NextResponse.json({ items: data ?? [] });
}

export async function PUT(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const ctx = await requireApiBusinessContext(["owner", "admin", "manager"]);
  if ("error" in ctx) return ctx.error;

  const { id } = await params;
  if (!isUuid(id)) {
    return NextResponse.json({ error: "ID produk tidak valid." }, { status: 400 });
  }

  const body = await request.json().catch(() => null);
  const parsed = recipeSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Data resep tidak valid." },
      { status: 400 }
    );
  }

  // Delete previous recipe rows for this product
  const { error: delErr } = await ctx.supabase
    .from("product_recipes")
    .delete()
    .eq("business_id", ctx.businessId)
    .eq("product_id", id);

  if (delErr) {
    return NextResponse.json(
      { error: toUserErrorMessage(delErr, "Gagal memperbarui resep produk. Pastikan migrasi database sudah dijalankan.") },
      { status: 400 }
    );
  }

  let estimatedCost = 0;
  if (parsed.data.items.length > 0) {
    const deduped = new Map<string, number>();
    for (const item of parsed.data.items) {
      if (item.ingredient_id === id) continue;
      deduped.set(item.ingredient_id, (deduped.get(item.ingredient_id) ?? 0) + item.quantity);
    }

    const rows = Array.from(deduped.entries()).map(([ingredient_id, quantity]) => ({
      business_id: ctx.businessId,
      product_id: id,
      ingredient_id,
      quantity,
    }));

    if (rows.length > 0) {
      const { error: insErr } = await ctx.supabase.from("product_recipes").insert(rows);
      if (insErr) {
        return NextResponse.json(
          { error: toUserErrorMessage(insErr, "Gagal menyimpan komposisi bahan.") },
          { status: 400 }
        );
      }

      const ingredientIds = rows.map((r) => r.ingredient_id);
      const { data: ingData } = await ctx.supabase
        .from("products")
        .select("id, cost_price")
        .eq("business_id", ctx.businessId)
        .in("id", ingredientIds);

      const costMap = new Map<string, number>();
      for (const ing of ingData ?? []) {
        costMap.set(ing.id, Number(ing.cost_price ?? 0));
      }
      for (const row of rows) {
        estimatedCost += (costMap.get(row.ingredient_id) ?? 0) * Number(row.quantity);
      }
    }
  }

  // Update product cost_price from recipe BOM if recipe has items
  if (parsed.data.items.length > 0 && estimatedCost >= 0) {
    await ctx.supabase
      .from("products")
      .update({ cost_price: Math.round(estimatedCost * 100) / 100 })
      .eq("id", id)
      .eq("business_id", ctx.businessId);
  }

  return NextResponse.json({ ok: true, estimated_cost: Math.round(estimatedCost * 100) / 100 });
}
