import { NextRequest, NextResponse } from "next/server";
import crypto from "crypto";
import { getAuthContext, requireRoleResponse } from "@/lib/auth/session";
import { readLocalDb, writeLocalDb } from "@/lib/db/demo-store";
import { evaluateStudentMilestones } from "@/lib/db/lms-service";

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

  const db = readLocalDb();
  const lesson = db.lessons.find(
    (l) => l.id === body.lessonId && l.schoolId === ctx.user.schoolId
  );
  if (!lesson) {
    return NextResponse.json({ error: "Lesson not found in your school." }, { status: 404 });
  }

  const now = new Date().toISOString();
  const existing = db.lessonProgress.find(
    (lp) => lp.studentId === ctx.user.id && lp.lessonId === lesson.id
  );

  const nextCompleted = body.isCompleted ?? true;
  const addedSeconds = Math.max(0, Math.min(7200, Number(body.timeSpentSeconds ?? 60)));

  if (existing) {
    existing.isCompleted = nextCompleted;
    existing.timeSpentSeconds += addedSeconds;
    existing.lastAccessedAt = now;
    existing.completedAt = nextCompleted ? existing.completedAt || now : null;
  } else {
    db.lessonProgress.push({
      id: `lp-${crypto.randomUUID()}`,
      schoolId: ctx.user.schoolId,
      studentId: ctx.user.id,
      moduleId: lesson.moduleId,
      lessonId: lesson.id,
      isCompleted: nextCompleted,
      timeSpentSeconds: addedSeconds,
      completedAt: nextCompleted ? now : null,
      lastAccessedAt: now,
    });
  }

  writeLocalDb(db);
  evaluateStudentMilestones(ctx.user.id, ctx.user.schoolId);

  return NextResponse.json({ ok: true, isCompleted: nextCompleted });
}
