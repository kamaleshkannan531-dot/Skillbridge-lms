import { NextRequest, NextResponse } from "next/server";
import { getAuthContext, requireRoleResponse } from "@/lib/auth/session";
import { gradeAttemptInDb } from "@/lib/db/assessment-mutations";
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

  const updated = await gradeAttemptInDb(
    ctx.user,
    parsed.data.attemptId,
    parsed.data.teacherFeedback,
    parsed.data.questionGrades
  );
  if (!updated) {
    return NextResponse.json({ error: "Assessment attempt not found." }, { status: 404 });
  }

  return NextResponse.json({ ok: true, attempt: updated });
}
