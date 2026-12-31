import { NextResponse } from "next/server";
import { requireApiBusinessContext } from "@/lib/api-auth";
import { recordAuditLog } from "@/lib/audit";
import { toUserErrorMessage } from "@/lib/error-messages";
import { checkRateLimit } from "@/lib/rate-limit";
import { getClientIp } from "@/lib/security";
import { customerSchema, expenseSchema, productSchema } from "@/lib/validators";

const MAX_ROWS = 500;

export async function POST(request: Request) {
  const rl = checkRateLimit(`import:${getClientIp(request)}`, 10, 60_000);
  if (!rl.allowed) {
    return NextResponse.json(
      { error: "Terlalu banyak permintaan impor. Silakan tunggu sebentar." },
      { status: 429 }
    );
  }

  // Only Owner can restore/import full JSON backup
  const ctx = await requireApiBusinessContext(["owner"]);
  if ("error" in ctx) return ctx.error;

  const body = await request.json().catch(() => null);
  if (!body || typeof body !== "object") {
    return NextResponse.json({ error: "Format file backup JSON tidak valid." }, { status: 400 });
  }

  const rawProducts: unknown[] = Array.isArray(body.products) ? body.products.slice(0, MAX_ROWS) : [];
  const rawCustomers: unknown[] = Array.isArray(body.customers) ? body.customers.slice(0, MAX_ROWS) : [];
  const rawExpenses: unknown[] = Array.isArray(body.expenses) ? body.expenses.slice(0, MAX_ROWS) : [];

  const validProducts = rawProducts.flatMap((p) => {
    const r = productSchema.safeParse(p);
    return r.success ? [{ business_id: ctx.businessId, ...r.data }] : [];
  });

  const validCustomers = rawCustomers.flatMap((c) => {
    const r = customerSchema.safeParse(c);
    return r.success ? [{ business_id: ctx.businessId, ...r.data }] : [];
  });

  const validExpenses = rawExpenses.flatMap((e) => {
    const r = expenseSchema.safeParse(e);
    return r.success
      ? [
          {
            business_id: ctx.businessId,
            created_by: ctx.user.id,
            category: r.data.category,
            description: r.data.description,
            amount: r.data.amount,
            payment_method: r.data.payment_method,
            expense_date: r.data.expense_date,
          },
        ]
      : [];
  });

  try {
    if (validProducts.length > 0) {
      const { error } = await ctx.supabase.from("products").insert(validProducts);
      if (error) {
        return NextResponse.json(
          { error: toUserErrorMessage(error, "Gagal memulihkan data produk.") },
          { status: 400 }
        );
      }
    }
    if (validCustomers.length > 0) {
      const { error } = await ctx.supabase.from("customers").insert(validCustomers);
      if (error) {
        return NextResponse.json(
          { error: toUserErrorMessage(error, "Gagal memulihkan data pelanggan.") },
          { status: 400 }
        );
      }
    }
    if (validExpenses.length > 0) {
      const { error } = await ctx.supabase.from("expenses").insert(validExpenses);
      if (error) {
        return NextResponse.json(
          { error: toUserErrorMessage(error, "Gagal memulihkan data pengeluaran.") },
          { status: 400 }
        );
      }
    }
  } catch (err) {
    return NextResponse.json(
      {
        error: toUserErrorMessage(
          err instanceof Error ? err.message : null,
          "Gagal memulihkan backup."
        ),
      },
      { status: 500 }
    );
  }

  await recordAuditLog(ctx.supabase, {
    businessId: ctx.businessId,
    actorId: ctx.user.id,
    action: "data.restore",
    entityType: "business_backup",
    entityId: ctx.businessId,
    metadata: {
      products: validProducts.length,
      customers: validCustomers.length,
      expenses: validExpenses.length,
    },
  });

  return NextResponse.json({
    ok: true,
    restored: {
      products: validProducts.length,
      customers: validCustomers.length,
      expenses: validExpenses.length,
    },
  });
}
