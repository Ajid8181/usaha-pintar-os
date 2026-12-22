import { NextResponse } from "next/server";
import { requireApiBusinessContext } from "@/lib/api-auth";
import { recordAuditLog } from "@/lib/audit";
import { toUserErrorMessage } from "@/lib/error-messages";
import { isUuid } from "@/lib/security";

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const ctx = await requireApiBusinessContext(["owner", "admin"]);
  if ("error" in ctx) return ctx.error;

  const { id } = await params;
  if (!isUuid(id)) {
    return NextResponse.json({ error: "ID undangan tidak valid." }, { status: 400 });
  }

  const newExpiry = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString();
  const { data, error } = await ctx.supabase
    .from("business_invitations")
    .update({ expires_at: newExpiry, status: "pending" })
    .eq("id", id)
    .eq("business_id", ctx.businessId)
    .select("id, business_id, email, role, token, status, expires_at, created_at")
    .maybeSingle();

  if (error || !data) {
    return NextResponse.json(
      { error: toUserErrorMessage(error, "Gagal memperpanjang undangan.") },
      { status: 400 }
    );
  }

  const origin = new URL(request.url).origin;
  return NextResponse.json({
    invitation: data,
    inviteUrl: `${origin}/invite/${data.token}`,
  });
}

export async function DELETE(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const ctx = await requireApiBusinessContext(["owner", "admin"]);
  if ("error" in ctx) return ctx.error;

  const { id } = await params;
  if (!isUuid(id)) {
    return NextResponse.json({ error: "ID undangan tidak valid." }, { status: 400 });
  }

  const { error } = await ctx.supabase
    .from("business_invitations")
    .update({ status: "revoked" })
    .eq("id", id)
    .eq("business_id", ctx.businessId);

  if (error) {
    return NextResponse.json(
      { error: toUserErrorMessage(error, "Gagal membatalkan undangan.") },
      { status: 400 }
    );
  }

  await recordAuditLog(ctx.supabase, {
    businessId: ctx.businessId,
    actorId: ctx.user.id,
    action: "member.invite_revoke",
    entityType: "business_invitations",
    entityId: id,
  });

  return NextResponse.json({ ok: true });
}
