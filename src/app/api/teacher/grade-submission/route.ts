import { NextRequest, NextResponse } from "next/server";
import crypto from "crypto";
import { getAuthContext, requireRoleResponse } from "@/lib/auth/session";
import { readLocalDb, writeLocalDb } from "@/lib/db/demo-store";
import { gradeSubmissionSchema } from "@/lib/validation";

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

  const parsed = gradeSubmissionSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid grading payload." },
      { status: 400 }
    );
  }

  const db = readLocalDb();
  const submission = db.submissions.find(
    (s) => s.id === parsed.data.submissionId && s.schoolId === ctx.user.schoolId
  );
  if (!submission) {
    return NextResponse.json({ error: "Submission not found in your school." }, { status: 404 });
  }

  const assignment = db.assignments.find((a) => a.id === submission.assignmentId);
  if (!assignment) {
    return NextResponse.json({ error: "Assignment not found." }, { status: 404 });
  }

  const boundedScore = Math.min(assignment.maxMarks, Math.max(0, parsed.data.score));
  const now = new Date().toISOString();

  submission.score = boundedScore;
  submission.teacherFeedback = parsed.data.teacherFeedback;
  submission.status = "graded";
  submission.gradedBy = ctx.user.id;
  submission.gradedAt = now;

  const pct = Math.round((boundedScore / assignment.maxMarks) * 100);
  const existingGrade = db.grades.find(
    (g) =>
      g.studentId === submission.studentId &&
      g.sourceType === "assignment" &&
      g.sourceId === assignment.id
  );

  if (existingGrade) {
    existingGrade.score = boundedScore;
    existingGrade.maxScore = assignment.maxMarks;
    existingGrade.percentage = pct;
    existingGrade.feedback = parsed.data.teacherFeedback;
    existingGrade.gradedBy = ctx.user.id;
    existingGrade.gradedAt = now;
  } else {
    db.grades.push({
      id: `grd-${crypto.randomUUID()}`,
      schoolId: ctx.user.schoolId,
      studentId: submission.studentId,
      courseId: assignment.courseId,
      moduleId: assignment.moduleId,
      sourceType: "assignment",
      sourceId: assignment.id,
      title: assignment.title,
      score: boundedScore,
      maxScore: assignment.maxMarks,
      percentage: pct,
      feedback: parsed.data.teacherFeedback,
      gradedBy: ctx.user.id,
      gradedAt: now,
    });
  }

  writeLocalDb(db);
  return NextResponse.json({ ok: true, submission });
}
