import { NextResponse } from "next/server";
import { requireApiBusinessContext } from "@/lib/api-auth";
import { toUserErrorMessage } from "@/lib/error-messages";
import { expenseSchema } from "@/lib/validators";

export async function GET() {
  const ctx = await requireApiBusinessContext();
  if ("error" in ctx) return ctx.error;

  const { data, error } = await ctx.supabase
    .from("expenses")
    .select("*")
    .eq("business_id", ctx.businessId)
    .order("expense_date", { ascending: false })
    .order("created_at", { ascending: false });

  if (error) {
    return NextResponse.json(
      { error: toUserErrorMessage(error, "Gagal memuat data pengeluaran.") },
      { status: 500 }
    );
  }

  return NextResponse.json({ expenses: data ?? [] });
}

export async function POST(request: Request) {
  const ctx = await requireApiBusinessContext(["owner", "admin", "manager"]);
  if ("error" in ctx) return ctx.error;

  const body = await request.json().catch(() => null);
  const parsed = expenseSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Data pengeluaran tidak valid" },
      { status: 400 }
    );
  }

  const payload = {
    business_id: ctx.businessId,
    category: parsed.data.category,
    description: parsed.data.description,
    amount: parsed.data.amount,
    payment_method: parsed.data.payment_method,
    expense_date: parsed.data.expense_date,
    is_inventory_purchase: parsed.data.is_inventory_purchase,
    receipt_url: parsed.data.receipt_url ?? null,
    is_recurring: parsed.data.is_recurring ?? false,
    recurring_day: parsed.data.is_recurring ? (parsed.data.recurring_day ?? Number(parsed.data.expense_date.slice(8, 10))) : null,
    recurring_last_generated: parsed.data.is_recurring ? parsed.data.expense_date.slice(0, 7) : null,
    created_by: ctx.user.id,
  };

  let { data, error } = await ctx.supabase
    .from("expenses")
    .insert(payload)
    .select()
    .maybeSingle();

  // Fallback if Sprint 3 migration columns have not been executed yet
  if (
    error &&
    /is_inventory_purchase|receipt_url|is_recurring|recurring_day|recurring_last_generated/i.test(
      error.message
    )
  ) {
    const legacyPayload = {
      business_id: ctx.businessId,
      category: parsed.data.category,
      description: parsed.data.description,
      amount: parsed.data.amount,
      payment_method: parsed.data.payment_method,
      expense_date: parsed.data.expense_date,
      created_by: ctx.user.id,
    };
    const retry = await ctx.supabase
      .from("expenses")
      .insert(legacyPayload)
      .select()
      .maybeSingle();
    data = retry.data;
    error = retry.error;
  }

  if (error || !data) {
    return NextResponse.json(
      { error: toUserErrorMessage(error, "Gagal menyimpan pengeluaran.") },
      { status: 400 }
    );
  }

  return NextResponse.json({ expense: data }, { status: 201 });
}
