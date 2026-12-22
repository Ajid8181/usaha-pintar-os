import { NextResponse } from "next/server";
import { requireApiBusinessContext } from "@/lib/api-auth";
import { recordAuditLog } from "@/lib/audit";
import { toUserErrorMessage } from "@/lib/error-messages";
import { isUuid } from "@/lib/security";
import { debtEntrySchema } from "@/lib/validators";

export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const ctx = await requireApiBusinessContext(["owner", "admin", "manager", "cashier"]);
  if ("error" in ctx) return ctx.error;

  const { id } = await params;
  if (!isUuid(id)) {
    return NextResponse.json({ error: "ID pelanggan tidak valid." }, { status: 400 });
  }

  const body = await request.json().catch(() => null);
  const parsed = debtEntrySchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Data hutang tidak valid." },
      { status: 400 }
    );
  }

  const { data: customer, error: fetchErr } = await ctx.supabase
    .from("customers")
    .select("id, name, debt_balance")
    .eq("id", id)
    .eq("business_id", ctx.businessId)
    .maybeSingle();

  if (fetchErr || !customer) {
    return NextResponse.json(
      { error: toUserErrorMessage(fetchErr, "Pelanggan tidak ditemukan.") },
      { status: 404 }
    );
  }

  const currentDebt = Number(customer.debt_balance ?? 0);
  const amount = Number(parsed.data.amount);

  if (parsed.data.type === "payment" && amount > currentDebt) {
    return NextResponse.json(
      { error: "Nominal pembayaran melebihi sisa hutang pelanggan." },
      { status: 400 }
    );
  }

  const nextDebt =
    parsed.data.type === "debt"
      ? currentDebt + amount
      : Math.max(0, currentDebt - amount);

  const { data: updated, error: updateErr } = await ctx.supabase
    .from("customers")
    .update({ debt_balance: nextDebt })
    .eq("id", id)
    .eq("business_id", ctx.businessId)
    .select()
    .maybeSingle();

  if (updateErr || !updated) {
    return NextResponse.json(
      { error: toUserErrorMessage(updateErr, "Gagal memperbarui sisa hutang pelanggan.") },
      { status: 400 }
    );
  }

  const { data: log } = await ctx.supabase
    .from("customer_debt_logs")
    .insert({
      business_id: ctx.businessId,
      customer_id: id,
      type: parsed.data.type,
      amount,
      note: parsed.data.note,
      created_by: ctx.user.id,
    })
    .select()
    .maybeSingle();

  await recordAuditLog(ctx.supabase, {
    businessId: ctx.businessId,
    actorId: ctx.user.id,
    action: parsed.data.type === "debt" ? "customer.debt_add" : "customer.debt_payment",
    entityType: "customers",
    entityId: id,
    metadata: { amount, previous_debt: currentDebt, new_debt: nextDebt, note: parsed.data.note },
  });

  return NextResponse.json({ customer: updated, log: log ?? null }, { status: 201 });
}
