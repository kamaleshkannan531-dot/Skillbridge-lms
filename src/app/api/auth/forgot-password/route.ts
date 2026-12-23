import { NextRequest, NextResponse } from "next/server";
import { readLocalDb, writeLocalDb } from "@/lib/db/demo-store";
import { checkRateLimit } from "@/lib/security/rate-limit";
import { createSupabaseServerClient, isSupabaseServerConfigured } from "@/lib/supabase/server";
import { forgotPasswordSchema } from "@/lib/validation";

export async function POST(req: NextRequest) {
  const ip = req.headers.get("x-forwarded-for") ?? "local";
  const rl = checkRateLimit(`forgot:${ip}`, 5, 60_000);
  if (!rl.allowed) {
    return NextResponse.json(
      { error: `Please wait ${rl.retryAfterSeconds}s before requesting another reset.` },
      { status: 429 }
    );
  }

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid request payload." }, { status: 400 });
  }

  const parsed = forgotPasswordSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Enter a valid email." },
      { status: 400 }
    );
  }

  if (isSupabaseServerConfigured()) {
    const supabase = await createSupabaseServerClient();
    const redirectTo = `${process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000"}/login`;
    await supabase.auth.resetPasswordForEmail(parsed.data.email, { redirectTo });
  } else {
    const db = readLocalDb();
    db.auditLogs.unshift({
      id: `audit-${Date.now()}`,
      schoolId: db.schools[0]?.id ?? null,
      actorId: null,
      actorRole: null,
      action: "PASSWORD_RESET_REQUESTED",
      entityType: "auth",
      entityId: null,
      metadata: { emailDomain: parsed.data.email.split("@")[1] ?? "unknown" },
      createdAt: new Date().toISOString(),
    });
    writeLocalDb(db);
  }

  // Never leak whether an account exists in the response
  return NextResponse.json({
    message:
      "If that school email is registered, password reset instructions have been initiated. Students in managed schools can also request a reset from their school administrator.",
  });
}
