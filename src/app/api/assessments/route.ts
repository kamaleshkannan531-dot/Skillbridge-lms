import { NextRequest, NextResponse } from "next/server";
import crypto from "crypto";
import { getAuthContext, requireRoleResponse } from "@/lib/auth/session";
import { readLocalDb, writeLocalDb } from "@/lib/db/demo-store";
import { createAssessmentSchema } from "@/lib/validation";

export async function POST(req: NextRequest) {
  const ctx = await getAuthContext();
  const authErr = requireRoleResponse(ctx, ["teacher", "admin"]);
  if (authErr || !ctx) return authErr!;

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON payload." }, { status: 400 });
  }

  const parsed = createAssessmentSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid assessment data." },
      { status: 400 }
    );
  }

  const db = readLocalDb();
  const course = db.courses.find((c) => c.schoolId === ctx.user.schoolId);
  if (!course) {
    return NextResponse.json({ error: "Course not found." }, { status: 404 });
  }

  const assessmentId = `asmt-${crypto.randomUUID()}`;
  const totalMarks = parsed.data.questions.reduce((acc, q) => acc + q.marks, 0);

  const newAssessment = {
    id: assessmentId,
    schoolId: ctx.user.schoolId,
    courseId: course.id,
    moduleId: parsed.data.moduleId ?? null,
    title: parsed.data.title,
    description: parsed.data.description ?? "",
    targetGradeBand: parsed.data.targetGradeBand ?? null,
    durationMinutes: parsed.data.durationMinutes,
    maxAttempts: parsed.data.maxAttempts,
    passingMarks: Math.min(totalMarks, parsed.data.passingMarks),
    totalMarks,
    randomizeQuestions: parsed.data.randomizeQuestions,
    isFinalExam: parsed.data.isFinalExam,
    isPublished: true,
    availableFrom: new Date().toISOString(),
    availableUntil: null,
  };

  db.assessments.push(newAssessment);

  parsed.data.questions.forEach((q, idx) => {
    const qId = `q-${crypto.randomUUID()}`;
    db.questions.push({
      id: qId,
      schoolId: ctx.user.schoolId,
      assessmentId,
      questionType: q.questionType,
      prompt: q.prompt,
      correctAnswerText: q.correctAnswerText ?? null,
      explanation: q.explanation ?? "",
      marks: q.marks,
      orderIndex: idx + 1,
      isInBank: true,
    });

    if (q.options && q.options.length > 0) {
      q.options.forEach((opt, oIdx) => {
        db.questionOptions.push({
          id: `opt-${crypto.randomUUID()}`,
          schoolId: ctx.user.schoolId,
          questionId: qId,
          optionText: opt.optionText,
          isCorrect: opt.isCorrect,
          orderIndex: oIdx + 1,
        });
      });
    }
  });

  db.auditLogs.unshift({
    id: `audit-${crypto.randomUUID()}`,
    schoolId: ctx.user.schoolId,
    actorId: ctx.user.id,
    actorRole: ctx.user.role,
    action: "CREATE_ASSESSMENT",
    entityType: "assessment",
    entityId: assessmentId,
    metadata: { title: newAssessment.title, totalMarks },
    createdAt: new Date().toISOString(),
  });

  writeLocalDb(db);
  return NextResponse.json({ assessment: newAssessment }, { status: 201 });
}
