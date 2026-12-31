import { NextResponse } from "next/server";
import { requireApiBusinessContext } from "@/lib/api-auth";
import { checkRateLimit } from "@/lib/rate-limit";
import { getClientIp } from "@/lib/security";

export async function GET(request: Request) {
  const rl = checkRateLimit(`search:${getClientIp(request)}`, 120, 60_000);
  if (!rl.allowed) {
    return NextResponse.json(
      { error: "Terlalu banyak pencarian. Silakan tunggu sebentar." },
      { status: 429 }
    );
  }

  const ctx = await requireApiBusinessContext();
  if ("error" in ctx) return ctx.error;

  const { searchParams } = new URL(request.url);
  const q = (searchParams.get("q") ?? "").trim();

  if (!q) {
    return NextResponse.json({ products: [], sales: [], customers: [] });
  }

  const pattern = `%${q.replace(/[%_,]/g, "")}%`;

  const [{ data: products }, { data: sales }, { data: customers }] = await Promise.all([
    ctx.supabase
      .from("products")
      .select("id, name, category, sell_price, stock")
      .eq("business_id", ctx.businessId)
      .ilike("name", pattern)
      .limit(5),
    ctx.supabase
      .from("sales")
      .select("id, invoice_number, total, status, sold_at")
      .eq("business_id", ctx.businessId)
      .ilike("invoice_number", pattern)
      .order("sold_at", { ascending: false })
      .limit(5),
    ctx.supabase
      .from("customers")
      .select("id, name, phone")
      .eq("business_id", ctx.businessId)
      .ilike("name", pattern)
      .limit(5),
  ]);

  return NextResponse.json({
    products: products ?? [],
    sales: sales ?? [],
    customers: customers ?? [],
  });
}
