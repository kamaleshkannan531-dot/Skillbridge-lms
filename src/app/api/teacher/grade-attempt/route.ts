import { NextRequest, NextResponse } from "next/server";
import { getAuthContext, requireRoleResponse } from "@/lib/auth/session";
import { readLocalDb, writeLocalDb } from "@/lib/db/demo-store";
import { evaluateStudentMilestones } from "@/lib/db/lms-service";
import { gradeAttemptSchema } from "@/lib/validation";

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

  const parsed = gradeAttemptSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid grading input." },
      { status: 400 }
    );
  }

  const db = readLocalDb();
  const attempt = db.attempts.find(
    (at) => at.id === parsed.data.attemptId && at.schoolId === ctx.user.schoolId
  );
  if (!attempt) {
    return NextResponse.json({ error: "Assessment attempt not found." }, { status: 404 });
  }

  const assessment = db.assessments.find((a) => a.id === attempt.assessmentId);
  const questions = db.questions.filter((q) => q.assessmentId === attempt.assessmentId);

  let descriptiveScore = 0;
  for (const qg of parsed.data.questionGrades) {
    const q = questions.find((item) => item.id === qg.questionId);
    if (!q) continue;
    const bounded = Math.min(q.marks, Math.max(0, qg.marksAwarded));
    const ans = db.studentAnswers.find(
      (sa) => sa.attemptId === attempt.id && sa.questionId === q.id
    );
    if (ans) {
      ans.marksAwarded = bounded;
      ans.teacherComment = qg.teacherComment ?? null;
      ans.isCorrect = bounded >= q.marks * 0.5;
    }
    if (q.questionType === "descriptive" || q.questionType === "short_answer") {
      descriptiveScore += bounded;
    }
  }

  const allAnswers = db.studentAnswers.filter((sa) => sa.attemptId === attempt.id);
  const totalScore = allAnswers.reduce((sum, sa) => sum + sa.marksAwarded, 0);
  const maxScore = attempt.maxScore || questions.reduce((sum, q) => sum + q.marks, 0);
  const percentage = maxScore > 0 ? Math.round((totalScore / maxScore) * 100) : 0;
  const now = new Date().toISOString();

  attempt.descriptiveScore = descriptiveScore;
  attempt.totalScore = totalScore;
  attempt.percentage = percentage;
  attempt.passed = assessment ? totalScore >= assessment.passingMarks : percentage >= 60;
  attempt.status = "graded";
  attempt.teacherFeedback = parsed.data.teacherFeedback ?? "Evaluated by teacher.";
  attempt.gradedBy = ctx.user.id;
  attempt.gradedAt = now;

  const existingGrade = db.grades.find(
    (g) =>
      g.studentId === attempt.studentId &&
      g.sourceType === "assessment" &&
      g.sourceId === attempt.assessmentId
  );
  if (existingGrade) {
    existingGrade.score = totalScore;
    existingGrade.maxScore = maxScore;
    existingGrade.percentage = percentage;
    existingGrade.feedback = attempt.teacherFeedback;
    existingGrade.gradedBy = ctx.user.id;
    existingGrade.gradedAt = now;
  }

  writeLocalDb(db);
  evaluateStudentMilestones(attempt.studentId, attempt.schoolId);

  return NextResponse.json({ ok: true, attempt });
}
