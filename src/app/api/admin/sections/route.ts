import { NextRequest, NextResponse } from "next/server";
import crypto from "crypto";
import { getAuthContext, requireRoleResponse } from "@/lib/auth/session";
import { readLocalDb, writeLocalDb } from "@/lib/db/demo-store";
import { isSupabaseDbEnabled, loadSchoolSnapshot } from "@/lib/db/repository";
import { createSupabaseAdminClient } from "@/lib/supabase/server";

export async function POST(req: NextRequest) {
  const ctx = await getAuthContext();
  const authErr = requireRoleResponse(ctx, ["admin"]);
  if (authErr || !ctx) return authErr!;

  let body: { classId?: string; name?: string; teacherId?: string | null };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON payload." }, { status: 400 });
  }

  if (!body.classId || !body.name?.trim()) {
    return NextResponse.json({ error: "classId and section name are required." }, { status: 400 });
  }

  const snapshot = await loadSchoolSnapshot(ctx.user.schoolId);
  const cls = snapshot.classes.find((c) => c.id === body.classId);
  if (!cls) {
    return NextResponse.json({ error: "Class not found." }, { status: 404 });
  }

  if (isSupabaseDbEnabled()) {
    const supabase = createSupabaseAdminClient();
    const { data, error } = await supabase
      .from("sections")
      .insert({
        school_id: ctx.user.schoolId,
        class_id: cls.id,
        name: body.name.trim(),
        teacher_id: body.teacherId || null,
      })
      .select("*")
      .single();
    if (error) {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }
    return NextResponse.json({ section: data }, { status: 201 });
  }

  const db = readLocalDb();
  const section = {
    id: `sec-${crypto.randomUUID()}`,
    schoolId: ctx.user.schoolId,
    classId: cls.id,
    name: body.name.trim(),
    teacherId: body.teacherId || null,
  };
  db.sections.push(section);
  writeLocalDb(db);
  return NextResponse.json({ section }, { status: 201 });
}

export async function PATCH(req: NextRequest) {
  const ctx = await getAuthContext();
  const authErr = requireRoleResponse(ctx, ["admin"]);
  if (authErr || !ctx) return authErr!;

  let body: { sectionId?: string; teacherId?: string | null };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON payload." }, { status: 400 });
  }

  if (!body.sectionId) {
    return NextResponse.json({ error: "sectionId is required." }, { status: 400 });
  }

  if (isSupabaseDbEnabled()) {
    const supabase = createSupabaseAdminClient();
    const { error } = await supabase
      .from("sections")
      .update({ teacher_id: body.teacherId || null })
      .eq("id", body.sectionId)
      .eq("school_id", ctx.user.schoolId);
    if (error) return NextResponse.json({ error: error.message }, { status: 400 });
    return NextResponse.json({ ok: true });
  }

  const db = readLocalDb();
  const sec = db.sections.find(
    (s) => s.id === body.sectionId && s.schoolId === ctx.user.schoolId
  );
  if (!sec) return NextResponse.json({ error: "Section not found." }, { status: 404 });
  sec.teacherId = body.teacherId || null;
  writeLocalDb(db);
  return NextResponse.json({ ok: true });
}
