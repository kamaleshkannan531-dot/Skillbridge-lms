import { NextRequest, NextResponse } from "next/server";
import { getAuthContext, requireRoleResponse } from "@/lib/auth/session";
import { submitAttemptAndGradeObjectiveInDb } from "@/lib/db/assessment-mutations";
import { submitAttemptSchema } from "@/lib/validation";

export async function POST(
  req: NextRequest,
  context: { params: Promise<{ assessmentId: string }> }
) {
  const ctx = await getAuthContext();
  const authErr = requireRoleResponse(ctx, ["student", "teacher", "admin"]);
  if (authErr || !ctx) return authErr!;

  const { assessmentId } = await context.params;
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON payload." }, { status: 400 });
  }

  const parsed = submitAttemptSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "attemptId is required." }, { status: 400 });
  }

  const result = await submitAttemptAndGradeObjectiveInDb(
    ctx.user,
    assessmentId,
    parsed.data.attemptId
  );
  if (!result) {
    return NextResponse.json({ error: "Assessment attempt not found." }, { status: 404 });
  }

  return NextResponse.json({
    attempt: result.attempt,
    reviewItems: result.reviewItems,
    requiresTeacherReview: result.attempt.status === "submitted",
  });
}
