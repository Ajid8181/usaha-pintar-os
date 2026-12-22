import { NextResponse } from "next/server";
import { z } from "zod";
import { requireApiBusinessContext } from "@/lib/api-auth";
import { recordAuditLog } from "@/lib/audit";
import { toUserErrorMessage } from "@/lib/error-messages";
import { isUuid } from "@/lib/security";

const roleUpdateSchema = z.object({
  role: z.enum(["admin", "manager", "cashier", "viewer"], {
    message: "Role tidak valid",
  }),
});

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const ctx = await requireApiBusinessContext(["owner", "admin"]);
  if ("error" in ctx) return ctx.error;

  const { id } = await params;
  if (!isUuid(id)) {
    return NextResponse.json({ error: "ID anggota tidak valid" }, { status: 400 });
  }

  const body = await request.json().catch(() => null);
  const parsed = roleUpdateSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Role tidak valid" },
      { status: 400 }
    );
  }

  // Fetch target member first to enforce self/owner/last-owner safeguards
  const { data: target } = await ctx.supabase
    .from("business_members")
    .select("id, user_id, role")
    .eq("id", id)
    .eq("business_id", ctx.businessId)
    .maybeSingle();

  if (!target) {
    return NextResponse.json({ error: "Anggota tidak ditemukan." }, { status: 404 });
  }

  if (target.user_id === ctx.user.id) {
    return NextResponse.json(
      { error: "Anda tidak dapat mengubah peran diri sendiri." },
      { status: 400 }
    );
  }

  if (target.role === "owner") {
    if (ctx.role !== "owner") {
      return NextResponse.json(
        { error: "Admin tidak dapat mengubah peran Pemilik." },
        { status: 403 }
      );
    }
    return NextResponse.json(
      { error: "Peran Pemilik tidak bisa diturunkan langsung. Gunakan fitur Transfer Kepemilikan." },
      { status: 400 }
    );
  }

  const { data, error } = await ctx.supabase
    .from("business_members")
    .update({ role: parsed.data.role })
    .eq("id", id)
    .eq("business_id", ctx.businessId)
    .neq("role", "owner")
    .select()
    .maybeSingle();

  if (error || !data) {
    return NextResponse.json(
      { error: toUserErrorMessage(error, "Gagal mengubah peran anggota.") },
      { status: 400 }
    );
  }

  await recordAuditLog(ctx.supabase, {
    businessId: ctx.businessId,
    actorId: ctx.user.id,
    action: "member.role_change",
    entityType: "business_members",
    entityId: id,
    metadata: { old_role: target.role, new_role: parsed.data.role },
  });

  return NextResponse.json({ member: data });
}

export async function DELETE(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const ctx = await requireApiBusinessContext(["owner", "admin"]);
  if ("error" in ctx) return ctx.error;

  const { id } = await params;
  if (!isUuid(id)) {
    return NextResponse.json({ error: "ID anggota tidak valid" }, { status: 400 });
  }

  const { data: target } = await ctx.supabase
    .from("business_members")
    .select("id, user_id, role")
    .eq("id", id)
    .eq("business_id", ctx.businessId)
    .maybeSingle();

  if (!target) {
    return NextResponse.json({ error: "Anggota tidak ditemukan." }, { status: 404 });
  }

  if (target.user_id === ctx.user.id) {
    return NextResponse.json(
      { error: "Anda tidak dapat mengeluarkan diri sendiri dari usaha." },
      { status: 400 }
    );
  }

  if (target.role === "owner") {
    return NextResponse.json(
      { error: "Pemilik terakhir tidak dapat dikeluarkan dari usaha." },
      { status: 400 }
    );
  }

  const { error } = await ctx.supabase
    .from("business_members")
    .delete()
    .eq("id", id)
    .eq("business_id", ctx.businessId)
    .neq("role", "owner");

  if (error) {
    return NextResponse.json(
      { error: toUserErrorMessage(error, "Gagal mengeluarkan anggota.") },
      { status: 400 }
    );
  }

  await recordAuditLog(ctx.supabase, {
    businessId: ctx.businessId,
    actorId: ctx.user.id,
    action: "member.remove",
    entityType: "business_members",
    entityId: id,
    metadata: { removed_role: target.role, removed_user_id: target.user_id },
  });

  return NextResponse.json({ ok: true });
}
