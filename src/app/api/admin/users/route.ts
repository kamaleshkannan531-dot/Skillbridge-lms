import { NextRequest, NextResponse } from "next/server";
import { getAuthContext, requireRoleResponse } from "@/lib/auth/session";
import { readLocalDb, writeLocalDb } from "@/lib/db/demo-store";
import { createStudentAccountInDb } from "@/lib/db/lms-service";
import { createUserSchema } from "@/lib/validation";

export async function POST(req: NextRequest) {
  const ctx = await getAuthContext();
  const authErr = requireRoleResponse(ctx, ["admin"]);
  if (authErr || !ctx) return authErr!;

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON payload." }, { status: 400 });
  }

  const parsed = createUserSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid user details." },
      { status: 400 }
    );
  }

  try {
    const created = createStudentAccountInDb(ctx.user, parsed.data);
    return NextResponse.json({ user: created }, { status: 201 });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to create user." },
      { status: 409 }
    );
  }
}

export async function PATCH(req: NextRequest) {
  const ctx = await getAuthContext();
  const authErr = requireRoleResponse(ctx, ["admin"]);
  if (authErr || !ctx) return authErr!;

  let body: {
    userId?: string;
    isActive?: boolean;
    accommodationExtraMinutes?: number;
    guardianConsentStatus?: "pending" | "verified" | "not_required";
    sectionId?: string | null;
  };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON payload." }, { status: 400 });
  }

  if (!body.userId) {
    return NextResponse.json({ error: "userId is required." }, { status: 400 });
  }

  const db = readLocalDb();
  const target = db.profiles.find(
    (p) => p.id === body.userId && p.schoolId === ctx.user.schoolId
  );
  if (!target) {
    return NextResponse.json({ error: "User not found in your school." }, { status: 404 });
  }

  if (typeof body.isActive === "boolean") target.isActive = body.isActive;
  if (typeof body.accommodationExtraMinutes === "number") {
    target.accommodationExtraMinutes = Math.max(0, Math.min(180, body.accommodationExtraMinutes));
  }
  if (body.guardianConsentStatus) {
    target.guardianConsentStatus = body.guardianConsentStatus;
    if (body.guardianConsentStatus === "verified") {
      target.guardianConsentAt = new Date().toISOString();
    }
  }
  if (body.sectionId !== undefined) {
    target.sectionId = body.sectionId;
  }

  db.auditLogs.unshift({
    id: `audit-${Date.now()}`,
    schoolId: ctx.user.schoolId,
    actorId: ctx.user.id,
    actorRole: ctx.user.role,
    action: "UPDATE_USER",
    entityType: "profile",
    entityId: target.id,
    metadata: {
      isActive: target.isActive,
      accommodationExtraMinutes: target.accommodationExtraMinutes,
      guardianConsentStatus: target.guardianConsentStatus,
    },
    createdAt: new Date().toISOString(),
  });

  writeLocalDb(db);
  return NextResponse.json({ ok: true });
}
