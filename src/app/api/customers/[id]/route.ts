import { NextResponse } from "next/server";
import { requireApiBusinessContext } from "@/lib/api-auth";
import { recordAuditLog } from "@/lib/audit";
import { toUserErrorMessage } from "@/lib/error-messages";
import { isUuid } from "@/lib/security";
import { customerSchema } from "@/lib/validators";

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const ctx = await requireApiBusinessContext(["owner", "admin", "manager", "cashier"]);
  if ("error" in ctx) return ctx.error;

  const { id } = await params;
  if (!isUuid(id)) {
    return NextResponse.json({ error: "ID pelanggan tidak valid" }, { status: 400 });
  }

  const body = await request.json().catch(() => null);
  const parsed = customerSchema.partial().safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Data pelanggan tidak valid" },
      { status: 400 }
    );
  }

  const { data, error } = await ctx.supabase
    .from("customers")
    .update(parsed.data)
    .eq("id", id)
    .eq("business_id", ctx.businessId)
    .select()
    .maybeSingle();

  if (error || !data) {
    return NextResponse.json(
      { error: toUserErrorMessage(error, "Pelanggan tidak ditemukan.") },
      { status: 404 }
    );
  }

  return NextResponse.json({ customer: data });
}

export async function DELETE(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const ctx = await requireApiBusinessContext(["owner", "admin", "manager"]);
  if ("error" in ctx) return ctx.error;

  const { id } = await params;
  if (!isUuid(id)) {
    return NextResponse.json({ error: "ID pelanggan tidak valid" }, { status: 400 });
  }

  const { error } = await ctx.supabase
    .from("customers")
    .delete()
    .eq("id", id)
    .eq("business_id", ctx.businessId);

  if (error) {
    return NextResponse.json(
      { error: toUserErrorMessage(error, "Gagal menghapus pelanggan.") },
      { status: 400 }
    );
  }

  await recordAuditLog(ctx.supabase, {
    businessId: ctx.businessId,
    actorId: ctx.user.id,
    action: "customer.delete",
    entityType: "customers",
    entityId: id,
  });

  return NextResponse.json({ ok: true });
}
