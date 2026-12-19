import { NextResponse } from "next/server";
import { requireApiBusinessContext } from "@/lib/api-auth";
import { recordAuditLog } from "@/lib/audit";
import { inviteMemberSchema } from "@/lib/validators";

export async function GET() {
  const ctx = await requireApiBusinessContext();
  if ("error" in ctx) return ctx.error;

  const { data, error } = await ctx.supabase
    .from("business_members")
    .select("*, profiles(id, full_name, email, phone)")
    .eq("business_id", ctx.businessId)
    .order("created_at", { ascending: true });

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({ members: data ?? [] });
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

  const { data, error } = await ctx.supabase.rpc("invite_business_member", {
    p_business_id: ctx.businessId,
    p_email: parsed.data.email,
    p_role: parsed.data.role,
  });

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 400 });
  }

  await recordAuditLog(ctx.supabase, {
    businessId: ctx.businessId,
    actorId: ctx.user.id,
    action: "member.invite",
    entityType: "business_members",
    entityId: data?.id ?? null,
    metadata: { email: parsed.data.email, role: parsed.data.role },
  });

  return NextResponse.json({ member: data }, { status: 201 });
}
