import { NextResponse } from "next/server";
import { isSupabaseDbEnabled } from "@/lib/db/repository";
import { isSupabaseServerConfigured } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

export async function GET() {
  return NextResponse.json(
    {
      status: "ok",
      app: "SkillBridge LMS",
      mode: isSupabaseDbEnabled()
        ? "supabase"
        : isSupabaseServerConfigured()
        ? "supabase-partial"
        : "demo",
      timestamp: new Date().toISOString(),
    },
    {
      headers: {
        "Cache-Control": "no-store",
      },
    }
  );
}
