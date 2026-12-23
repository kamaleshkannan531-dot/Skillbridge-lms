import { NextRequest, NextResponse } from "next/server";
import crypto from "crypto";
import {
  buildAttemptQuestionOrder,
  computeEffectiveDeadline,
  sanitizeQuestionsForStudent,
} from "@/lib/assessment/engine";
import { getAuthContext, requireRoleResponse } from "@/lib/auth/session";
import { readLocalDb, writeLocalDb } from "@/lib/db/demo-store";

export async function POST(
  _req: NextRequest,
  context: { params: Promise<{ assessmentId: string }> }
) {
  const ctx = await getAuthContext();
  const authErr = requireRoleResponse(ctx, ["student", "teacher", "admin"]);
  if (authErr || !ctx) return authErr!;

  const { assessmentId } = await context.params;
  const db = readLocalDb();

  const assessment = db.assessments.find(
    (a) => a.id === assessmentId && a.schoolId === ctx.user.schoolId && a.isPublished
  );
  if (!assessment) {
    return NextResponse.json({ error: "Assessment not found." }, { status: 404 });
  }

  const questions = db.questions.filter(
    (q) => q.assessmentId === assessment.id && q.schoolId === ctx.user.schoolId
  );
  const options = db.questionOptions.filter((o) => o.schoolId === ctx.user.schoolId);

  const existingAttempts = db.attempts
    .filter(
      (at) =>
        at.assessmentId === assessment.id &&
        at.studentId === ctx.user.id &&
        at.schoolId === ctx.user.schoolId
    )
    .sort((a, b) => b.attemptNumber - a.attemptNumber);

  // Resume active attempt if still within deadline
  let attempt = existingAttempts.find((at) => at.status === "in_progress");
  if (attempt && new Date(attempt.expiresAt).getTime() <= Date.now()) {
    // Expired attempt remains closed; don't resume
    attempt = undefined;
  }

  if (!attempt) {
    if (existingAttempts.length >= assessment.maxAttempts) {
      return NextResponse.json(
        { error: `Maximum attempt limit (${assessment.maxAttempts}) reached for this assessment.` },
        { status: 400 }
      );
    }

    const nowIso = new Date().toISOString();
    const extraMinutes = ctx.user.accommodationExtraMinutes ?? 0;
    const expiresAt = computeEffectiveDeadline(
      nowIso,
      assessment.durationMinutes,
      extraMinutes
    ).toISOString();

    const questionOrder = buildAttemptQuestionOrder(questions, assessment.randomizeQuestions);
    attempt = {
      id: `att-${crypto.randomUUID()}`,
      schoolId: ctx.user.schoolId,
      assessmentId: assessment.id,
      studentId: ctx.user.id,
      attemptNumber: existingAttempts.length + 1,
      questionOrder,
      status: "in_progress",
      startedAt: nowIso,
      expiresAt,
      submittedAt: null,
      objectiveScore: 0,
      descriptiveScore: 0,
      totalScore: 0,
      maxScore: assessment.totalMarks,
      percentage: 0,
      passed: false,
      teacherFeedback: null,
      gradedBy: null,
      gradedAt: null,
    };

    db.attempts.push(attempt);
    writeLocalDb(db);
  }

  const savedAnswers = db.studentAnswers.filter((sa) => sa.attemptId === attempt.id);
  // STRICT SECURITY: Never send correctAnswerText, isCorrect, or explanation before submission
  const sanitizedQuestions = sanitizeQuestionsForStudent(
    questions,
    options,
    attempt.questionOrder
  );

  return NextResponse.json({
    attempt: {
      id: attempt.id,
      attemptNumber: attempt.attemptNumber,
      status: attempt.status,
      startedAt: attempt.startedAt,
      expiresAt: attempt.expiresAt,
      extraAccommodationMinutes: ctx.user.accommodationExtraMinutes ?? 0,
    },
    assessment: {
      id: assessment.id,
      title: assessment.title,
      description: assessment.description,
      durationMinutes: assessment.durationMinutes,
      totalMarks: assessment.totalMarks,
      passingMarks: assessment.passingMarks,
      maxAttempts: assessment.maxAttempts,
    },
    questions: sanitizedQuestions,
    savedAnswers: savedAnswers.map((a) => ({
      questionId: a.questionId,
      selectedOptionId: a.selectedOptionId ?? null,
      answerText: a.answerText ?? "",
    })),
  });
}
