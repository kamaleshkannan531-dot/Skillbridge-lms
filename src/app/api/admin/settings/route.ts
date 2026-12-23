import { NextRequest, NextResponse } from "next/server";
import { getAuthContext, requireRoleResponse } from "@/lib/auth/session";
import { readLocalDb, writeLocalDb } from "@/lib/db/demo-store";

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

  const db = readLocalDb();
  const profile = db.profiles.find((p) => p.id === ctx.user.id);
  if (!profile) {
    return NextResponse.json({ error: "Profile not found." }, { status: 404 });
  }

  if (body.preferredTheme && ["light", "dark", "system"].includes(body.preferredTheme)) {
    profile.preferredTheme = body.preferredTheme;
  }

  if (body.requestDataDeletion) {
    profile.deletionRequestedAt = new Date().toISOString();
    db.auditLogs.unshift({
      id: `audit-${Date.now()}`,
      schoolId: ctx.user.schoolId,
      actorId: ctx.user.id,
      actorRole: ctx.user.role,
      action: "DATA_DELETION_REQUESTED",
      entityType: "profile",
      entityId: ctx.user.id,
      metadata: { requestedAt: profile.deletionRequestedAt },
      createdAt: new Date().toISOString(),
    });
  }

  if (ctx.user.role === "admin") {
    const school = db.schools.find((s) => s.id === ctx.user.schoolId);
    if (school) {
      if (body.schoolName && body.schoolName.trim().length >= 3) {
        school.name = body.schoolName.trim();
      }
      if (body.principalName !== undefined) {
        school.principalName = body.principalName.trim();
      }
      if (typeof body.dataRetentionDays === "number" && body.dataRetentionDays >= 30) {
        school.dataRetentionDays = body.dataRetentionDays;
      }
      if (typeof body.requireGuardianConsent === "boolean") {
        school.requireGuardianConsent = body.requireGuardianConsent;
      }
    }
  }

  writeLocalDb(db);
  return NextResponse.json({ ok: true });
}
