import { NextResponse } from "next/server";
import { requireApiBusinessContext } from "@/lib/api-auth";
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
    return NextResponse.json({ error: error.message }, { status: 500 });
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
    created_by: ctx.user.id,
  };

  let { data, error } = await ctx.supabase
    .from("expenses")
    .insert(payload)
    .select()
    .single();

  // Fallback if SQL migration adding is_inventory_purchase has not been executed yet
  if (error && error.message.toLowerCase().includes("is_inventory_purchase")) {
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
      .single();
    data = retry.data;
    error = retry.error;
  }

  if (error || !data) {
    return NextResponse.json(
      { error: error?.message ?? "Gagal menyimpan pengeluaran" },
      { status: 400 }
    );
  }

  return NextResponse.json({ expense: data }, { status: 201 });
}
