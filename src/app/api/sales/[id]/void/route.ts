import { NextResponse } from "next/server";
import { requireApiBusinessContext } from "@/lib/api-auth";

export async function POST(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const ctx = await requireApiBusinessContext(["owner", "admin", "manager"]);
  if ("error" in ctx) return ctx.error;

  const { id } = await params;

  const { data, error } = await ctx.supabase.rpc("void_sale_atomic", {
    p_business_id: ctx.businessId,
    p_sale_id: id,
  });

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 400 });
  }

  return NextResponse.json({ sale: data });
}
