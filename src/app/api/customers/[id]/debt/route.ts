import { NextResponse } from "next/server";
import { requireApiBusinessContext } from "@/lib/api-auth";
import { toUserErrorMessage } from "@/lib/error-messages";
import { checkRateLimit } from "@/lib/rate-limit";
import { getClientIp, isUuid } from "@/lib/security";
import { debtEntrySchema } from "@/lib/validators";

export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const rl = checkRateLimit(`debt:${getClientIp(request)}`, 40, 60_000);
  if (!rl.allowed) {
    return NextResponse.json(
      { error: "Terlalu banyak permintaan pencatatan piutang. Silakan tunggu sebentar." },
      { status: 429 }
    );
  }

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

  // Row-level lock (FOR UPDATE) + balance update + ledger row + audit log in one atomic transaction
  const { data, error } = await ctx.supabase.rpc("record_customer_debt_atomic", {
    p_business_id: ctx.businessId,
    p_customer_id: id,
    p_type: parsed.data.type,
    p_amount: parsed.data.amount,
    p_note: parsed.data.note,
  });

  if (error || !data) {
    return NextResponse.json(
      { error: toUserErrorMessage(error, "Gagal memperbarui sisa hutang pelanggan.") },
      { status: 400 }
    );
  }

  const result = data as { customer: Record<string, unknown>; log: Record<string, unknown> | null };
  return NextResponse.json(
    { customer: result.customer, log: result.log ?? null },
    { status: 201 }
  );
}
