import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

export async function GET() {
  const supabase = await createClient();
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({
      authenticated: false,
      authError: authError?.message ?? null,
    });
  }

  const { data: members, error: memberError } = await supabase
    .from("business_members")
    .select("business_id, role")
    .eq("user_id", user.id);

  const ids = (members ?? []).map((m) => m.business_id as string);
  const { data: businesses, error: businessError } =
    ids.length > 0
      ? await supabase.from("businesses").select("id, name").in("id", ids)
      : { data: [], error: null };

  return NextResponse.json({
    authenticated: true,
    userId: user.id,
    memberCount: members?.length ?? 0,
    memberError: memberError?.message ?? null,
    businessCount: businesses?.length ?? 0,
    businessError: businessError?.message ?? null,
  });
}
