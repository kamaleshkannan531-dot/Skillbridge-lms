import { NextRequest, NextResponse } from "next/server";
import crypto from "crypto";
import { gradeObjectiveQuestion } from "@/lib/assessment/engine";
import { getAuthContext, requireRoleResponse } from "@/lib/auth/session";
import { readLocalDb, writeLocalDb } from "@/lib/db/demo-store";
import { evaluateStudentMilestones } from "@/lib/db/lms-service";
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

  const db = readLocalDb();
  const assessment = db.assessments.find(
    (a) => a.id === assessmentId && a.schoolId === ctx.user.schoolId
  );
  const attempt = db.attempts.find(
    (at) =>
      at.id === parsed.data.attemptId &&
      at.assessmentId === assessmentId &&
      at.studentId === ctx.user.id &&
      at.schoolId === ctx.user.schoolId
  );

  if (!assessment || !attempt) {
    return NextResponse.json({ error: "Assessment attempt not found." }, { status: 404 });
  }

  const questions = db.questions.filter((q) => q.assessmentId === assessment.id);
  const options = db.questionOptions.filter((o) => o.schoolId === ctx.user.schoolId);

  let objectiveScore = 0;
  let requiresTeacherReview = false;
  const maxScore = questions.reduce((sum, q) => sum + q.marks, 0);

  if (attempt.status === "in_progress") {
    const nowIso = new Date().toISOString();

    for (const q of questions) {
      let ans = db.studentAnswers.find(
        (sa) => sa.attemptId === attempt.id && sa.questionId === q.id
      );
      const graded = gradeObjectiveQuestion(q, options, ans);

      if (graded.requiresManualReview) {
        requiresTeacherReview = true;
      } else {
        objectiveScore += graded.marksAwarded;
      }

      if (ans) {
        ans.isCorrect = graded.isCorrect;
        ans.marksAwarded = graded.marksAwarded;
      } else {
        ans = {
          id: `sa-${crypto.randomUUID()}`,
          schoolId: ctx.user.schoolId,
          attemptId: attempt.id,
          questionId: q.id,
          selectedOptionId: null,
          answerText: null,
          isCorrect: graded.isCorrect,
          marksAwarded: graded.marksAwarded,
          savedAt: nowIso,
        };
        db.studentAnswers.push(ans);
      }
    }

    attempt.objectiveScore = objectiveScore;
    attempt.totalScore = objectiveScore + attempt.descriptiveScore;
    attempt.maxScore = maxScore;
    attempt.percentage = maxScore > 0 ? Math.round((attempt.totalScore / maxScore) * 100) : 0;
    attempt.passed = !requiresTeacherReview && attempt.totalScore >= assessment.passingMarks;
    attempt.status = requiresTeacherReview ? "submitted" : "graded";
    attempt.submittedAt = nowIso;
    if (!requiresTeacherReview) {
      attempt.gradedAt = nowIso;
    }

    // Record grade ledger entry
    const existingGrade = db.grades.find(
      (g) =>
        g.studentId === ctx.user.id &&
        g.sourceType === "assessment" &&
        g.sourceId === assessment.id
    );
    if (existingGrade) {
      if (attempt.totalScore >= existingGrade.score) {
        existingGrade.score = attempt.totalScore;
        existingGrade.maxScore = maxScore;
        existingGrade.percentage = attempt.percentage;
        existingGrade.gradedAt = nowIso;
      }
    } else {
      db.grades.push({
        id: `grd-${crypto.randomUUID()}`,
        schoolId: ctx.user.schoolId,
        studentId: ctx.user.id,
        courseId: assessment.courseId,
        moduleId: assessment.moduleId,
        sourceType: "assessment",
        sourceId: assessment.id,
        title: assessment.title,
        score: attempt.totalScore,
        maxScore,
        percentage: attempt.percentage,
        feedback: requiresTeacherReview
          ? "Objective questions auto-graded; descriptive response awaiting teacher evaluation."
          : "Auto-graded upon submission.",
        gradedAt: nowIso,
      });
    }

    writeLocalDb(db);
    evaluateStudentMilestones(ctx.user.id, ctx.user.schoolId);
  }

  // After submission, return detailed review including explanations and correct answers
  const answers = db.studentAnswers.filter((sa) => sa.attemptId === attempt.id);
  const reviewItems = attempt.questionOrder
    .map((qId) => questions.find((q) => q.id === qId))
    .filter((q): q is NonNullable<typeof q> => Boolean(q))
    .map((q) => {
      const ans = answers.find((a) => a.questionId === q.id);
      const qOpts = options
        .filter((o) => o.questionId === q.id)
        .sort((a, b) => a.orderIndex - b.orderIndex);
      return {
        questionId: q.id,
        questionType: q.questionType,
        prompt: q.prompt,
        marks: q.marks,
        marksAwarded: ans?.marksAwarded ?? 0,
        isCorrect: ans?.isCorrect ?? null,
        studentSelectedOptionId: ans?.selectedOptionId ?? null,
        studentAnswerText: ans?.answerText ?? "",
        correctAnswerText: q.correctAnswerText ?? null,
        explanation: q.explanation ?? "",
        teacherComment: ans?.teacherComment ?? null,
        options: qOpts.map((o) => ({
          id: o.id,
          optionText: o.optionText,
          isCorrect: o.isCorrect,
        })),
      };
    });

  return NextResponse.json({
    attempt,
    reviewItems,
    requiresTeacherReview: attempt.status === "submitted",
  });
}
