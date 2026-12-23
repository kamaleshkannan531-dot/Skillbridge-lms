import { NextRequest, NextResponse } from "next/server";
import crypto from "crypto";
import { getAuthContext, requireRoleResponse } from "@/lib/auth/session";
import { readLocalDb, writeLocalDb } from "@/lib/db/demo-store";
import { createLessonSchema } from "@/lib/validation";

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

  const parsed = createLessonSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid lesson payload." },
      { status: 400 }
    );
  }

  const db = readLocalDb();
  const mod = db.modules.find(
    (m) => m.id === parsed.data.moduleId && m.schoolId === ctx.user.schoolId
  );
  if (!mod) {
    return NextResponse.json({ error: "Module not found." }, { status: 404 });
  }

  const existingInModule = db.lessons.filter((l) => l.moduleId === mod.id);
  const lessonId = `les-${crypto.randomUUID()}`;
  const newLesson = {
    id: lessonId,
    schoolId: ctx.user.schoolId,
    moduleId: mod.id,
    orderIndex: existingInModule.length + 1,
    title: parsed.data.title,
    content6_8: parsed.data.content6_8,
    content9_10: parsed.data.content9_10,
    content11_12: parsed.data.content11_12,
    videoUrl: parsed.data.videoUrl || null,
    attachmentUrl: parsed.data.attachmentName ? `/api/materials/${lessonId}` : null,
    attachmentName: parsed.data.attachmentName || null,
    durationMinutes: parsed.data.durationMinutes,
    isPublished: true,
  };

  db.lessons.push(newLesson);

  if (parsed.data.attachmentName) {
    db.studyMaterials.push({
      id: lessonId,
      schoolId: ctx.user.schoolId,
      moduleId: mod.id,
      title: `${mod.title} — ${parsed.data.title}`,
      fileName: parsed.data.attachmentName,
      mimeType: "text/plain",
      contentText: `SkillBridge LMS Study Material\nModule: ${mod.title}\nLesson: ${parsed.data.title}\n\n${parsed.data.content9_10}\n`,
      uploadedBy: ctx.user.id,
      createdAt: new Date().toISOString(),
    });
  }

  writeLocalDb(db);
  return NextResponse.json({ lesson: newLesson }, { status: 201 });
}
