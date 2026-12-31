import { NextResponse } from "next/server";
import { requireApiBusinessContext } from "@/lib/api-auth";
import { recordAuditLog } from "@/lib/audit";
import { buildCsvContent } from "@/lib/csv";
import { checkRateLimit } from "@/lib/rate-limit";
import { getClientIp } from "@/lib/security";

export async function GET(request: Request) {
  const rl = checkRateLimit(`export:${getClientIp(request)}`, 20, 60_000);
  if (!rl.allowed) {
    return NextResponse.json(
      { error: "Terlalu banyak permintaan ekspor. Silakan tunggu sebentar." },
      { status: 429 }
    );
  }

  const ctx = await requireApiBusinessContext(["owner", "admin"]);
  if ("error" in ctx) return ctx.error;

  const { searchParams } = new URL(request.url);
  const format = searchParams.get("format") ?? "json";
  const entity = searchParams.get("entity") ?? "all";

  if (format === "csv") {
    if (entity === "products") {
      const { data } = await ctx.supabase
        .from("products")
        .select("name, sku, category, unit, cost_price, sell_price, stock, min_stock, is_active")
        .eq("business_id", ctx.businessId)
        .order("name", { ascending: true });
      const rows = [
        ["name", "sku", "category", "unit", "cost_price", "sell_price", "stock", "min_stock", "is_active"],
        ...(data ?? []).map((p) => [
          p.name,
          p.sku,
          p.category,
          p.unit,
          p.cost_price,
          p.sell_price,
          p.stock,
          p.min_stock,
          p.is_active,
        ]),
      ];
      return new NextResponse(buildCsvContent(rows), {
        status: 200,
        headers: {
          "Content-Type": "text/csv; charset=utf-8",
          "Content-Disposition": `attachment; filename="produk-${ctx.businessId.slice(0, 8)}.csv"`,
          "Cache-Control": "no-store",
        },
      });
    }

    if (entity === "sales") {
      const { data } = await ctx.supabase
        .from("sales")
        .select("invoice_number, payment_method, status, subtotal, discount, total, total_cost, profit, sold_at, notes")
        .eq("business_id", ctx.businessId)
        .order("sold_at", { ascending: false })
        .limit(2000);
      const rows = [
        ["invoice_number", "payment_method", "status", "subtotal", "discount", "total", "total_cost", "profit", "sold_at", "notes"],
        ...(data ?? []).map((s) => [
          s.invoice_number,
          s.payment_method,
          s.status,
          s.subtotal,
          s.discount,
          s.total,
          s.total_cost,
          s.profit,
          s.sold_at,
          s.notes,
        ]),
      ];
      return new NextResponse(buildCsvContent(rows), {
        status: 200,
        headers: {
          "Content-Type": "text/csv; charset=utf-8",
          "Content-Disposition": `attachment; filename="penjualan-${ctx.businessId.slice(0, 8)}.csv"`,
          "Cache-Control": "no-store",
        },
      });
    }

    if (entity === "expenses") {
      const { data } = await ctx.supabase
        .from("expenses")
        .select("expense_date, category, description, amount, payment_method")
        .eq("business_id", ctx.businessId)
        .order("expense_date", { ascending: false })
        .limit(2000);
      const rows = [
        ["expense_date", "category", "description", "amount", "payment_method"],
        ...(data ?? []).map((e) => [
          e.expense_date,
          e.category,
          e.description,
          e.amount,
          e.payment_method,
        ]),
      ];
      return new NextResponse(buildCsvContent(rows), {
        status: 200,
        headers: {
          "Content-Type": "text/csv; charset=utf-8",
          "Content-Disposition": `attachment; filename="pengeluaran-${ctx.businessId.slice(0, 8)}.csv"`,
          "Cache-Control": "no-store",
        },
      });
    }

    if (entity === "customers") {
      const { data } = await ctx.supabase
        .from("customers")
        .select("name, phone, email, address, notes")
        .eq("business_id", ctx.businessId)
        .order("name", { ascending: true });
      const rows = [
        ["name", "phone", "email", "address", "notes"],
        ...(data ?? []).map((c) => [c.name, c.phone, c.email, c.address, c.notes]),
      ];
      return new NextResponse(buildCsvContent(rows), {
        status: 200,
        headers: {
          "Content-Type": "text/csv; charset=utf-8",
          "Content-Disposition": `attachment; filename="pelanggan-${ctx.businessId.slice(0, 8)}.csv"`,
          "Cache-Control": "no-store",
        },
      });
    }

    return NextResponse.json({ error: "Jenis data ekspor tidak dikenali." }, { status: 400 });
  }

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
