import { NextResponse } from "next/server";
import { requireApiBusinessContext } from "@/lib/api-auth";
import { toUserErrorMessage } from "@/lib/error-messages";

export async function GET(request: Request) {
  const ctx = await requireApiBusinessContext(["owner", "admin"]);
  if ("error" in ctx) return ctx.error;

  const { searchParams } = new URL(request.url);
  const action = searchParams.get("action")?.trim();

  let query = ctx.supabase
    .from("audit_logs")
    .select("id, actor_id, action, entity_type, entity_id, metadata, created_at")
    .eq("business_id", ctx.businessId)
    .order("created_at", { ascending: false })
    .limit(50);

  if (action && action !== "all") {
    query = query.eq("action", action);
  }

  const { data: logs, error } = await query;
  if (error) {
    if (/does not exist/i.test(error.message ?? "")) {
      return NextResponse.json({ logs: [] });
    }
    return NextResponse.json(
      { error: toUserErrorMessage(error, "Gagal memuat riwayat aktivitas.") },
      { status: 500 }
    );
  }

  const actorIds = Array.from(
    new Set((logs ?? []).map((l) => l.actor_id as string).filter(Boolean))
  );
  const { data: profiles } =
    actorIds.length > 0
      ? await ctx.supabase
          .from("profiles")
          .select("id, full_name, email")
          .in("id", actorIds)
      : { data: [] };

  const profileMap = new Map(
    (profiles ?? []).map((p) => [p.id as string, p.full_name || p.email || "Pengguna"])
  );

  const enriched = (logs ?? []).map((l) => ({
    ...l,
    actor_name: l.actor_id ? profileMap.get(l.actor_id as string) ?? "Anggota Tim" : "Sistem",
  }));

  return NextResponse.json({ logs: enriched });
}
