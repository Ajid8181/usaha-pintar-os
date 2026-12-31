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

  // Validates all ingredients belong to business before replacing recipe atomically
  const { data, error } = await ctx.supabase.rpc("save_product_recipe_atomic", {
    p_business_id: ctx.businessId,
    p_product_id: id,
    p_items: parsed.data.items,
  });

  if (error || !data) {
    return NextResponse.json(
      {
        error: toUserErrorMessage(
          error,
          "Gagal memperbarui resep produk. Pastikan seluruh bahan milik usaha ini."
        ),
      },
      { status: 400 }
    );
  }

  return NextResponse.json(data);
}
