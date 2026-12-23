import { NextRequest, NextResponse } from "next/server";
import { getAuthContext, requireRoleResponse } from "@/lib/auth/session";
import { updateSettingsInDb } from "@/lib/db/assessment-mutations";

export async function PATCH(req: NextRequest) {
  const ctx = await getAuthContext();
  const authErr = requireRoleResponse(ctx, ["student", "teacher", "admin"]);
  if (authErr || !ctx) return authErr!;

  let body: {
    preferredTheme?: "light" | "dark" | "system";
    requestDataDeletion?: boolean;
    schoolName?: string;
    principalName?: string;
    dataRetentionDays?: number;
    requireGuardianConsent?: boolean;
  };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON payload." }, { status: 400 });
  }

  const ok = await updateSettingsInDb(ctx.user, body);
  if (!ok) {
    return NextResponse.json({ error: "Profile not found." }, { status: 404 });
  }

  return NextResponse.json({ ok: true });
}
