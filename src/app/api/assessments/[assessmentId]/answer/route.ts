import { NextRequest, NextResponse } from "next/server";
import { getAuthContext, requireRoleResponse } from "@/lib/auth/session";
import { upsertStudentAnswerInDb } from "@/lib/db/mutations";
import { loadSchoolSnapshot } from "@/lib/db/repository";
import { saveAnswerSchema } from "@/lib/validation";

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

  const parsed = saveAnswerSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid answer data." },
      { status: 400 }
    );
  }

  const db = await loadSchoolSnapshot(ctx.user.schoolId);
  const attempt = db.attempts.find(
    (at) =>
      at.id === parsed.data.attemptId &&
      at.assessmentId === assessmentId &&
      at.studentId === ctx.user.id &&
      at.schoolId === ctx.user.schoolId
  );

  if (!attempt) {
    return NextResponse.json({ error: "Attempt not found." }, { status: 404 });
  }
  if (attempt.status !== "in_progress") {
    return NextResponse.json({ error: "Attempt is already submitted." }, { status: 409 });
  }
  if (Date.now() > new Date(attempt.expiresAt).getTime() + 30_000) {
    return NextResponse.json({ error: "Assessment time window has expired." }, { status: 409 });
  }

  const now = new Date().toISOString();
  await upsertStudentAnswerInDb({
    schoolId: ctx.user.schoolId,
    attemptId: attempt.id,
    questionId: parsed.data.questionId,
    selectedOptionId: parsed.data.selectedOptionId ?? null,
    answerText: parsed.data.answerText ?? null,
    savedAt: now,
  });

  return NextResponse.json({ savedAt: now });
}
