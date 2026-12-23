import { NextRequest, NextResponse } from "next/server";
import { getAuthContext, requireRoleResponse } from "@/lib/auth/session";
import { updateUserInDb } from "@/lib/db/assessment-mutations";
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
    const created = await createStudentAccountInDb(ctx.user, parsed.data);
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

  const updated = await updateUserInDb(ctx.user, {
    userId: body.userId,
    isActive: body.isActive,
    accommodationExtraMinutes: body.accommodationExtraMinutes,
    guardianConsentStatus: body.guardianConsentStatus,
    sectionId: body.sectionId,
  });

  if (!updated) {
    return NextResponse.json({ error: "User not found in your school." }, { status: 404 });
  }

  return NextResponse.json({ ok: true });
}
