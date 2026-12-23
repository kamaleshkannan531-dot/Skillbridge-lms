import { NextRequest, NextResponse } from "next/server";
import { getAuthContext, requireRoleResponse } from "@/lib/auth/session";
import { evaluateStudentMilestones } from "@/lib/db/lms-service";
import { toggleLessonProgressInDb } from "@/lib/db/mutations";

export async function POST(req: NextRequest) {
  const ctx = await getAuthContext();
  const authErr = requireRoleResponse(ctx, ["student", "teacher", "admin"]);
  if (authErr || !ctx) return authErr!;

  let body: { lessonId?: string; isCompleted?: boolean; timeSpentSeconds?: number };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  if (!body.lessonId) {
    return NextResponse.json({ error: "lessonId is required." }, { status: 400 });
  }

  const nextCompleted = body.isCompleted ?? true;
  const addedSeconds = Math.max(0, Math.min(7200, Number(body.timeSpentSeconds ?? 60)));

  const res = await toggleLessonProgressInDb(
    ctx.user,
    body.lessonId,
    nextCompleted,
    addedSeconds
  );
  if (!res.ok) {
    return NextResponse.json({ error: res.error }, { status: res.status });
  }

  await evaluateStudentMilestones(ctx.user.id, ctx.user.schoolId);
  return NextResponse.json({ ok: true, isCompleted: nextCompleted });
}
