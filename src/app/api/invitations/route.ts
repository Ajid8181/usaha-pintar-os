import crypto from "crypto";
import { NextResponse } from "next/server";
import { requireApiBusinessContext } from "@/lib/api-auth";
import { recordAuditLog } from "@/lib/audit";
import { toUserErrorMessage } from "@/lib/error-messages";
import { inviteMemberSchema } from "@/lib/validators";

export async function GET() {
  const ctx = await requireApiBusinessContext(["owner", "admin"]);
  if ("error" in ctx) return ctx.error;

  const { data, error } = await ctx.supabase
    .from("business_invitations")
    .select("id, business_id, email, role, token, status, expires_at, created_at")
    .eq("business_id", ctx.businessId)
    .eq("status", "pending")
    .order("created_at", { ascending: false });

  if (error) {
    // Gracefully return empty list if migration not yet applied
    if (/does not exist/i.test(error.message ?? "")) {
      return NextResponse.json({ invitations: [] });
    }
    return NextResponse.json(
      { error: toUserErrorMessage(error, "Gagal memuat daftar undangan.") },
      { status: 500 }
    );
  }

  return NextResponse.json({ invitations: data ?? [] });
}

export async function POST(request: Request) {
  const ctx = await requireApiBusinessContext(["owner", "admin"]);
  if ("error" in ctx) return ctx.error;

  const body = await request.json().catch(() => null);
  const parsed = inviteMemberSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Data undangan tidak valid" },
      { status: 400 }
    );
  }

  const origin = new URL(request.url).origin;
  const email = parsed.data.email.toLowerCase();
  const token = crypto.randomBytes(24).toString("base64url");
  const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString();

  // Revoke any older pending invite for the same email in this business
  await ctx.supabase
    .from("business_invitations")
    .update({ status: "revoked" })
    .eq("business_id", ctx.businessId)
    .eq("email", email)
    .eq("status", "pending");

  const { data, error } = await ctx.supabase
    .from("business_invitations")
    .insert({
      business_id: ctx.businessId,
      email,
      role: parsed.data.role,
      token,
      status: "pending",
      invited_by: ctx.user.id,
      expires_at: expiresAt,
    })
    .select("id, business_id, email, role, token, status, expires_at, created_at")
    .maybeSingle();

  if (error || !data) {
    return NextResponse.json(
      { error: toUserErrorMessage(error, "Gagal membuat tautan undangan.") },
      { status: 400 }
    );
  }

  const inviteUrl = `${origin}/invite/${token}`;

  await recordAuditLog(ctx.supabase, {
    businessId: ctx.businessId,
    actorId: ctx.user.id,
    action: "member.invite",
    entityType: "business_invitations",
    entityId: data.id,
    metadata: { email, role: parsed.data.role },
  });

  return NextResponse.json({ invitation: data, inviteUrl }, { status: 201 });
}
