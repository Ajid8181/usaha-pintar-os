import { NextResponse } from "next/server";
import { requireApiBusinessContext } from "@/lib/api-auth";
import { recordAuditLog } from "@/lib/audit";

export async function GET() {
  const ctx = await requireApiBusinessContext(["owner", "admin"]);
  if ("error" in ctx) return ctx.error;

  const [
    { data: profile },
    { data: business },
    { data: products },
    { data: customers },
    { data: sales },
    { data: expenses },
  ] = await Promise.all([
    ctx.supabase.from("profiles").select("id, full_name, email, phone, created_at").eq("id", ctx.user.id).maybeSingle(),
    ctx.supabase.from("businesses").select("id, name, category, address, phone, currency, created_at").eq("id", ctx.businessId).maybeSingle(),
    ctx.supabase.from("products").select("id, sku, name, category, unit, cost_price, sell_price, stock, min_stock, is_active, created_at").eq("business_id", ctx.businessId),
    ctx.supabase.from("customers").select("id, name, phone, email, address, notes, created_at").eq("business_id", ctx.businessId),
    ctx.supabase.from("sales").select("id, invoice_number, payment_method, status, subtotal, discount, total, total_cost, profit, notes, sold_at").eq("business_id", ctx.businessId).order("sold_at", { ascending: false }).limit(1000),
    ctx.supabase.from("expenses").select("id, category, description, amount, payment_method, expense_date, created_at").eq("business_id", ctx.businessId).order("expense_date", { ascending: false }).limit(1000),
  ]);

  await recordAuditLog(ctx.supabase, {
    businessId: ctx.businessId,
    actorId: ctx.user.id,
    action: "data.export",
    entityType: "business_export",
    entityId: ctx.businessId,
  });

  const payload = {
    exportedAt: new Date().toISOString(),
    notice: "Ekspor data Usaha Pintar OS untuk memenuhi hak portabilitas data (UU PDP No. 27 Tahun 2022).",
    profile: profile ?? null,
    business: business ?? null,
    products: products ?? [],
    customers: customers ?? [],
    sales: sales ?? [],
    expenses: expenses ?? [],
  };

  return new NextResponse(JSON.stringify(payload, null, 2), {
    status: 200,
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Content-Disposition": `attachment; filename="usaha-pintar-data-${ctx.businessId.slice(0, 8)}.json"`,
      "Cache-Control": "no-store",
    },
  });
}
