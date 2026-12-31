import crypto from "crypto";
import { NextResponse } from "next/server";
import { requireApiBusinessContext } from "@/lib/api-auth";
import { recordAuditLog } from "@/lib/audit";
import { toUserErrorMessage } from "@/lib/error-messages";
import { checkRateLimit } from "@/lib/rate-limit";
import { getClientIp, getTrustedAppOrigin, isUuid } from "@/lib/security";

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const rl = checkRateLimit(`invite-resend:${getClientIp(request)}`, 20, 60_000);
  if (!rl.allowed) {
    return NextResponse.json(
      { error: "Terlalu banyak permintaan. Silakan tunggu sebentar." },
      { status: 429 }
    );
  }

  const ctx = await requireApiBusinessContext(["owner", "admin"]);
  if ("error" in ctx) return ctx.error;

  const { id } = await params;
  if (!isUuid(id)) {
    return NextResponse.json({ error: "ID undangan tidak valid." }, { status: 400 });
  }

  // Rotate token on resend & extend expiry 7 days
  const newToken = crypto.randomBytes(24).toString("base64url");
  const newExpiry = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString();
  const { data, error } = await ctx.supabase
    .from("business_invitations")
    .update({ token: newToken, expires_at: newExpiry, status: "pending" })
    .eq("id", id)
    .eq("business_id", ctx.businessId)
    .select("id, business_id, email, role, status, expires_at, created_at")
    .maybeSingle();

  if (error || !data) {
    return NextResponse.json(
      { error: toUserErrorMessage(error, "Gagal memperpanjang undangan.") },
      { status: 400 }
    );
  }

  const origin = getTrustedAppOrigin();
  return NextResponse.json({
    invitation: data,
    inviteUrl: `${origin}/invite/${newToken}`,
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
