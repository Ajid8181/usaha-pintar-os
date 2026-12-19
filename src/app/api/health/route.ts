import { NextResponse } from "next/server";
import { isSupabaseConfigured } from "@/lib/supabase/server";

export async function GET() {
  return NextResponse.json(
    {
      ok: true,
      service: "usaha-pintar-os",
      version: "0.2.0",
      supabaseConfigured: isSupabaseConfigured(),
      region: process.env.VERCEL_REGION ?? "local",
      timestamp: new Date().toISOString(),
    },
    {
      headers: {
        "Cache-Control": "no-store, max-age=0",
      },
    }
  );
}
