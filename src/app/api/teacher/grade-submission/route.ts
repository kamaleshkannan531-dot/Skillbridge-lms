import { NextRequest, NextResponse } from "next/server";
import { getAuthContext, requireRoleResponse } from "@/lib/auth/session";
import { gradeSubmissionInDb } from "@/lib/db/mutations";
import { loadSchoolSnapshot } from "@/lib/db/repository";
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

  const db = await loadSchoolSnapshot(ctx.user.schoolId);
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
  const updated = await gradeSubmissionInDb(
    ctx.user,
    submission,
    assignment,
    boundedScore,
    parsed.data.teacherFeedback
  );

  return NextResponse.json({ ok: true, submission: updated });
}
