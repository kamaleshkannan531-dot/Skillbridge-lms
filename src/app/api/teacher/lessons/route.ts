import { NextRequest, NextResponse } from "next/server";
import { getAuthContext, requireRoleResponse } from "@/lib/auth/session";
import { createLessonInDb } from "@/lib/db/mutations";
import { loadSchoolSnapshot, isSupabaseDbEnabled } from "@/lib/db/repository";
import { readLocalDb, writeLocalDb } from "@/lib/db/demo-store";
import { createSupabaseAdminClient } from "@/lib/supabase/server";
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

  const lesson = await createLessonInDb(ctx.user, parsed.data);
  if (!lesson) {
    return NextResponse.json({ error: "Module not found." }, { status: 404 });
  }

  // If an explicit storage attachmentUrl was uploaded via /api/upload, persist it
  if (parsed.data.attachmentUrl) {
    if (isSupabaseDbEnabled()) {
      const supabase = createSupabaseAdminClient();
      await supabase
        .from("lessons")
        .update({ attachment_url: parsed.data.attachmentUrl })
        .eq("id", lesson.id);
    } else {
      const db = readLocalDb();
      const target = db.lessons.find((l) => l.id === lesson.id);
      if (target) {
        target.attachmentUrl = parsed.data.attachmentUrl;
        writeLocalDb(db);
      }
    }
    lesson.attachmentUrl = parsed.data.attachmentUrl;
  }

  return NextResponse.json({ lesson }, { status: 201 });
}

export async function PATCH(req: NextRequest) {
  const ctx = await getAuthContext();
  const authErr = requireRoleResponse(ctx, ["teacher", "admin"]);
  if (authErr || !ctx) return authErr!;

  let body: {
    lessonId?: string;
    title?: string;
    content6_8?: string;
    content9_10?: string;
    content11_12?: string;
    videoUrl?: string;
    attachmentName?: string;
    attachmentUrl?: string;
    durationMinutes?: number;
  };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON payload." }, { status: 400 });
  }

  if (!body.lessonId) {
    return NextResponse.json({ error: "lessonId is required." }, { status: 400 });
  }

  const snapshot = await loadSchoolSnapshot(ctx.user.schoolId);
  const existing = snapshot.lessons.find((l) => l.id === body.lessonId);
  if (!existing) {
    return NextResponse.json({ error: "Lesson not found." }, { status: 404 });
  }

  if (isSupabaseDbEnabled()) {
    const supabase = createSupabaseAdminClient();
    const patch: Record<string, unknown> = {};
    if (body.title) patch.title = body.title.trim();
    if (body.content6_8) patch.content_6_8 = body.content6_8;
    if (body.content9_10) patch.content_9_10 = body.content9_10;
    if (body.content11_12) patch.content_11_12 = body.content11_12;
    if (body.videoUrl !== undefined) patch.video_url = body.videoUrl || null;
    if (body.attachmentName !== undefined) patch.attachment_name = body.attachmentName || null;
    if (body.attachmentUrl !== undefined) patch.attachment_url = body.attachmentUrl || null;
    if (body.durationMinutes) patch.duration_minutes = body.durationMinutes;

    const { data, error } = await supabase
      .from("lessons")
      .update(patch)
      .eq("id", existing.id)
      .eq("school_id", ctx.user.schoolId)
      .select("*")
      .single();

    if (error || !data) {
      return NextResponse.json({ error: error?.message ?? "Update failed." }, { status: 500 });
    }
    return NextResponse.json({ lesson: data });
  }

  const db = readLocalDb();
  const target = db.lessons.find(
    (l) => l.id === body.lessonId && l.schoolId === ctx.user.schoolId
  );
  if (!target) {
    return NextResponse.json({ error: "Lesson not found." }, { status: 404 });
  }

  if (body.title) target.title = body.title.trim();
  if (body.content6_8) target.content6_8 = body.content6_8;
  if (body.content9_10) target.content9_10 = body.content9_10;
  if (body.content11_12) target.content11_12 = body.content11_12;
  if (body.videoUrl !== undefined) target.videoUrl = body.videoUrl || null;
  if (body.attachmentName !== undefined) target.attachmentName = body.attachmentName || null;
  if (body.attachmentUrl !== undefined) target.attachmentUrl = body.attachmentUrl || null;
  if (body.durationMinutes) target.durationMinutes = body.durationMinutes;

  writeLocalDb(db);
  return NextResponse.json({ lesson: target });
}
