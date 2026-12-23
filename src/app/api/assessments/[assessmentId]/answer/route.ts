import { NextRequest, NextResponse } from "next/server";
import crypto from "crypto";
import { getAuthContext, requireRoleResponse } from "@/lib/auth/session";
import { readLocalDb, writeLocalDb } from "@/lib/db/demo-store";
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

  const db = readLocalDb();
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

  // Allow a 30-second network grace buffer past expiresAt
  if (Date.now() > new Date(attempt.expiresAt).getTime() + 30_000) {
    return NextResponse.json({ error: "Assessment time window has expired." }, { status: 409 });
  }

  const now = new Date().toISOString();
  const existing = db.studentAnswers.find(
    (sa) => sa.attemptId === attempt.id && sa.questionId === parsed.data.questionId
  );

  if (existing) {
    existing.selectedOptionId = parsed.data.selectedOptionId ?? null;
    existing.answerText = parsed.data.answerText ?? null;
    existing.savedAt = now;
  } else {
    db.studentAnswers.push({
      id: `sa-${crypto.randomUUID()}`,
      schoolId: ctx.user.schoolId,
      attemptId: attempt.id,
      questionId: parsed.data.questionId,
      selectedOptionId: parsed.data.selectedOptionId ?? null,
      answerText: parsed.data.answerText ?? null,
      isCorrect: null,
      marksAwarded: 0,
      savedAt: now,
    });
  }

  writeLocalDb(db);
  return NextResponse.json({ savedAt: now });
}
