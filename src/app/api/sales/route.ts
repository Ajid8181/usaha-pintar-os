import { NextResponse } from "next/server";
import { requireApiBusinessContext } from "@/lib/api-auth";
import { checkRateLimit } from "@/lib/rate-limit";
import { toUserErrorMessage } from "@/lib/error-messages";
import { getClientIp } from "@/lib/security";
import { saleSchema } from "@/lib/validators";

export async function GET() {
  const ctx = await requireApiBusinessContext();
  if ("error" in ctx) return ctx.error;

  const { data, error } = await ctx.supabase
    .from("sales")
    .select("*, customers(id, name, phone)")
    .eq("business_id", ctx.businessId)
    .order("sold_at", { ascending: false })
    .limit(200);

  if (error) {
    return NextResponse.json(
      { error: toUserErrorMessage(error, "Gagal memuat riwayat penjualan.") },
      { status: 500 }
    );
  }

  return NextResponse.json({ sales: data ?? [] });
}

export async function POST(request: Request) {
  const ip = getClientIp(request);
  const rl = checkRateLimit(`sales:${ip}`, 60, 60_000);
  if (!rl.allowed) {
    return NextResponse.json(
      { error: "Terlalu banyak permintaan transaksi. Silakan tunggu sebentar." },
      { status: 429 }
    );
  }

  const ctx = await requireApiBusinessContext(["owner", "admin", "manager", "cashier"]);
  if ("error" in ctx) return ctx.error;

  const body = await request.json().catch(() => null);
  const parsed = saleSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Data transaksi tidak valid" },
      { status: 400 }
    );
  }

  // Pre-check BOM recipe ingredient stock sufficiency before committing sale
  const productIds = parsed.data.items.map((i) => i.product_id);
  const { data: recipeRows } = await ctx.supabase
    .from("product_recipes")
    .select("product_id, ingredient_id, quantity")
    .eq("business_id", ctx.businessId)
    .in("product_id", productIds);

  const ingredientNeeds = new Map<string, number>();
  if (recipeRows && recipeRows.length > 0) {
    const qtyByProduct = new Map<string, number>();
    for (const item of parsed.data.items) {
      qtyByProduct.set(item.product_id, (qtyByProduct.get(item.product_id) ?? 0) + item.quantity);
    }
    for (const r of recipeRows) {
      const soldQty = qtyByProduct.get(r.product_id) ?? 0;
      if (soldQty > 0) {
        ingredientNeeds.set(
          r.ingredient_id,
          (ingredientNeeds.get(r.ingredient_id) ?? 0) + Number(r.quantity) * soldQty
        );
      }
    }

    if (ingredientNeeds.size > 0) {
      const ingIds = Array.from(ingredientNeeds.keys());
      const { data: ingProducts } = await ctx.supabase
        .from("products")
        .select("id, name, stock, unit")
        .eq("business_id", ctx.businessId)
        .in("id", ingIds);

      for (const ing of ingProducts ?? []) {
        const needed = ingredientNeeds.get(ing.id) ?? 0;
        const available = Number(ing.stock ?? 0);
        if (available < needed) {
          return NextResponse.json(
            {
              error: `Stok bahan baku "${ing.name}" tidak cukup (butuh ${needed} ${ing.unit}, tersedia ${available} ${ing.unit}).`,
            },
            { status: 400 }
          );
        }
      }
    }
  }

  const { data, error } = await ctx.supabase.rpc("create_sale_atomic", {
    p_business_id: ctx.businessId,
    p_customer_id: parsed.data.customer_id ?? null,
    p_payment_method: parsed.data.payment_method,
    p_discount: parsed.data.discount,
    p_notes: parsed.data.notes,
    p_items: parsed.data.items,
    p_idempotency_key: parsed.data.idempotency_key ?? null,
  });

  if (error || !data) {
    return NextResponse.json(
      { error: toUserErrorMessage(error, "Gagal memproses transaksi. Silakan coba lagi.") },
      { status: 400 }
    );
  }

  // Deduct BOM ingredient stocks after successful sale
  if (ingredientNeeds.size > 0) {
    const ingIds = Array.from(ingredientNeeds.keys());
    const { data: ingProducts } = await ctx.supabase
      .from("products")
      .select("id, stock")
      .eq("business_id", ctx.businessId)
      .in("id", ingIds);

    for (const ing of ingProducts ?? []) {
      const used = ingredientNeeds.get(ing.id) ?? 0;
      const prevStock = Number(ing.stock ?? 0);
      const nextStock = Math.max(0, prevStock - used);
      await ctx.supabase
        .from("products")
        .update({ stock: nextStock })
        .eq("id", ing.id)
        .eq("business_id", ctx.businessId);
      await ctx.supabase.from("stock_movements").insert({
        business_id: ctx.businessId,
        product_id: ing.id,
        type: "sale",
        quantity: -used,
        previous_stock: prevStock,
        new_stock: nextStock,
        reference_id: data.id ?? null,
        note: `Pemakaian resep ${data.invoice_number ?? ""}`.trim(),
        created_by: ctx.user.id,
      });
    }
  }

  // Update customer loyalty points if enabled
  if (parsed.data.customer_id) {
    const { data: biz } = await ctx.supabase
      .from("businesses")
      .select("loyalty_settings")
      .eq("id", ctx.businessId)
      .maybeSingle();

    const loyalty = biz?.loyalty_settings as { enabled?: boolean; amount_per_point?: number } | null;
    if (loyalty?.enabled) {
      const amountPerPoint = Math.max(100, Number(loyalty.amount_per_point ?? 10000));
      const earned = Math.floor(Number(data.total ?? 0) / amountPerPoint);
      const redeemed = Number(parsed.data.points_redeemed ?? 0);
      if (earned > 0 || redeemed > 0) {
        const { data: cust } = await ctx.supabase
          .from("customers")
          .select("loyalty_points")
          .eq("id", parsed.data.customer_id)
          .eq("business_id", ctx.businessId)
          .maybeSingle();
        if (cust) {
          const nextPts = Math.max(0, Number(cust.loyalty_points ?? 0) - redeemed + earned);
          await ctx.supabase
            .from("customers")
            .update({ loyalty_points: nextPts })
            .eq("id", parsed.data.customer_id)
            .eq("business_id", ctx.businessId);
        }
      }
    }
  }

  return NextResponse.json({ sale: data }, { status: 201 });
}
