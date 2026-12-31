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

  // All pricing (variants, wholesale, tax), idempotency, product stock,
  // BOM ingredient deduction, and loyalty points run inside one atomic RPC.
  const { data, error } = await ctx.supabase.rpc("create_sale_atomic", {
    p_business_id: ctx.businessId,
    p_customer_id: parsed.data.customer_id ?? null,
    p_payment_method: parsed.data.payment_method,
    p_discount: parsed.data.discount,
    p_points_redeemed: parsed.data.points_redeemed ?? 0,
    p_notes: parsed.data.notes,
    p_items: parsed.data.items.map((it) => ({
      product_id: it.product_id,
      variant_id: it.variant_id ?? null,
      quantity: it.quantity,
    })),
    p_idempotency_key: parsed.data.idempotency_key ?? null,
  });

  if (error || !data) {
    return NextResponse.json(
      { error: toUserErrorMessage(error, "Gagal memproses transaksi. Silakan coba lagi.") },
      { status: 400 }
    );
  }

  const payload =
    typeof data === "object" && data !== null && "sale" in data
      ? (data as { sale: Record<string, unknown>; was_replayed?: boolean })
      : { sale: data as Record<string, unknown>, was_replayed: false };

  return NextResponse.json(
    { sale: payload.sale, was_replayed: Boolean(payload.was_replayed) },
    { status: payload.was_replayed ? 200 : 201 }
  );
}
