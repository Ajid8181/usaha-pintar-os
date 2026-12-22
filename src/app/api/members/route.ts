import { NextResponse } from "next/server";
import { requireApiBusinessContext } from "@/lib/api-auth";
import { recordAuditLog } from "@/lib/audit";
import { toUserErrorMessage } from "@/lib/error-messages";
import { inviteMemberSchema } from "@/lib/validators";

export async function GET() {
  const ctx = await requireApiBusinessContext();
  if ("error" in ctx) return ctx.error;

  const { data: memberRows, error } = await ctx.supabase
    .from("business_members")
    .select("id, business_id, user_id, role, invited_by, created_at")
    .eq("business_id", ctx.businessId)
    .order("created_at", { ascending: true });

  if (error) {
    return NextResponse.json(
      { error: toUserErrorMessage(error, "Gagal memuat daftar anggota tim.") },
      { status: 500 }
    );
  }

  const userIds = Array.from(
    new Set((memberRows ?? []).map((m) => m.user_id as string).filter(Boolean))
  );
  const { data: profileRows } =
    userIds.length > 0
      ? await ctx.supabase
          .from("profiles")
          .select("id, full_name, email, phone")
          .in("id", userIds)
      : { data: [] };

  const profileMap = new Map(
    (profileRows ?? []).map((p) => [p.id as string, p])
  );

  const members = (memberRows ?? []).map((m) => ({
    ...m,
    profiles: profileMap.get(m.user_id as string) ?? null,
  }));

  return NextResponse.json({ members });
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
    return NextResponse.json(
      { error: toUserErrorMessage(error, "Gagal menambahkan anggota tim.") },
      { status: 400 }
    );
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
