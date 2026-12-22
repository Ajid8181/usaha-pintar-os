import { NextResponse } from "next/server";
import { requireApiBusinessContext } from "@/lib/api-auth";
import { toUserErrorMessage } from "@/lib/error-messages";
import { productSchema } from "@/lib/validators";

export async function GET() {
  const ctx = await requireApiBusinessContext();
  if ("error" in ctx) return ctx.error;

  const { data, error } = await ctx.supabase
    .from("products")
    .select("*")
    .eq("business_id", ctx.businessId)
    .order("created_at", { ascending: false });

  if (error) {
    return NextResponse.json(
      { error: toUserErrorMessage(error, "Gagal memuat daftar produk.") },
      { status: 500 }
    );
  }

  return NextResponse.json({ products: data ?? [] });
}

export async function POST(request: Request) {
  const ctx = await requireApiBusinessContext(["owner", "admin", "manager"]);
  if ("error" in ctx) return ctx.error;

  const body = await request.json().catch(() => null);
  const parsed = productSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Data produk tidak valid" },
      { status: 400 }
    );
  }

  const { data, error } = await ctx.supabase
    .from("products")
    .insert({
      business_id: ctx.businessId,
      sku: parsed.data.sku,
      name: parsed.data.name,
      category: parsed.data.category,
      unit: parsed.data.unit,
      cost_price: parsed.data.cost_price,
      sell_price: parsed.data.sell_price,
      stock: parsed.data.stock,
      min_stock: parsed.data.min_stock,
      is_active: parsed.data.is_active,
    })
    .select()
    .maybeSingle();

  if (error || !data) {
    return NextResponse.json(
      { error: toUserErrorMessage(error, "Gagal menambahkan produk.") },
      { status: 400 }
    );
  }

  // Record initial stock movement if stock > 0
  if (parsed.data.stock > 0) {
    await ctx.supabase.from("stock_movements").insert({
      business_id: ctx.businessId,
      product_id: data.id,
      type: "in",
      quantity: parsed.data.stock,
      previous_stock: 0,
      new_stock: parsed.data.stock,
      note: "Stok awal produk",
      created_by: ctx.user.id,
    });
  }

  return NextResponse.json({ product: data }, { status: 201 });
}
