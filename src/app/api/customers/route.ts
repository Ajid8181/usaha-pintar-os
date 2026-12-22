import { NextResponse } from "next/server";
import { requireApiBusinessContext } from "@/lib/api-auth";
import { toUserErrorMessage } from "@/lib/error-messages";
import { customerSchema } from "@/lib/validators";

export async function GET() {
  const ctx = await requireApiBusinessContext();
  if ("error" in ctx) return ctx.error;

  const { data, error } = await ctx.supabase
    .from("customers")
    .select("*")
    .eq("business_id", ctx.businessId)
    .order("created_at", { ascending: false });

  if (error) {
    return NextResponse.json(
      { error: toUserErrorMessage(error, "Gagal memuat data pelanggan.") },
      { status: 500 }
    );
  }

  return NextResponse.json({ customers: data ?? [] });
}

export async function POST(request: Request) {
  const ctx = await requireApiBusinessContext(["owner", "admin", "manager", "cashier"]);
  if ("error" in ctx) return ctx.error;

  const body = await request.json().catch(() => null);
  const parsed = customerSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Data pelanggan tidak valid" },
      { status: 400 }
    );
  }

  const { data, error } = await ctx.supabase
    .from("customers")
    .insert({
      business_id: ctx.businessId,
      name: parsed.data.name,
      phone: parsed.data.phone,
      email: parsed.data.email,
      address: parsed.data.address,
      notes: parsed.data.notes,
    })
    .select()
    .maybeSingle();

  if (error || !data) {
    return NextResponse.json(
      { error: toUserErrorMessage(error, "Gagal menambahkan pelanggan.") },
      { status: 400 }
    );
  }

  return NextResponse.json({ customer: data }, { status: 201 });
}
