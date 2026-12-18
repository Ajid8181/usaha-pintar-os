import { NextResponse } from "next/server";
import { z } from "zod";
import { requireApiBusinessContext } from "@/lib/api-auth";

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
  const body = await request.json().catch(() => null);
  const parsed = roleUpdateSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Role tidak valid" },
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
    .single();

  if (error || !data) {
    return NextResponse.json(
      { error: error?.message ?? "Gagal mengubah role anggota" },
      { status: 400 }
    );
  }

  return NextResponse.json({ member: data });
}

export async function DELETE(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const ctx = await requireApiBusinessContext(["owner", "admin"]);
  if ("error" in ctx) return ctx.error;

  const { id } = await params;

  const { error } = await ctx.supabase
    .from("business_members")
    .delete()
    .eq("id", id)
    .eq("business_id", ctx.businessId)
    .neq("role", "owner");

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 400 });
  }

  return NextResponse.json({ ok: true });
}
