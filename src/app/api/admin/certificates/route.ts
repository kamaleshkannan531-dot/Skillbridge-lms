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

  let body: { studentId?: string };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON payload." }, { status: 400 });
  }

  if (!body.studentId) {
    return NextResponse.json({ error: "studentId is required." }, { status: 400 });
  }

  const snapshot = await loadSchoolSnapshot(ctx.user.schoolId);
  const student = snapshot.profiles.find(
    (p) => p.id === body.studentId && p.role === "student"
  );
  const school = snapshot.schools[0];
  const course = snapshot.courses[0];
  if (!student || !school || !course) {
    return NextResponse.json({ error: "Student or course not found." }, { status: 404 });
  }

  const certCode = `SB-${school.code.slice(0, 6)}-${new Date().getFullYear()}-${crypto
    .randomBytes(2)
    .toString("hex")
    .toUpperCase()}`;

  if (isSupabaseDbEnabled()) {
    const supabase = createSupabaseAdminClient();
    const { data, error } = await supabase
      .from("certificates")
      .upsert(
        {
          school_id: ctx.user.schoolId,
          student_id: student.id,
          course_id: course.id,
          certificate_code: certCode,
          student_name_snapshot: student.fullName,
          school_name_snapshot: school.name,
          course_title_snapshot: course.title,
          completion_percentage: 100,
          revoked_at: null,
        },
        { onConflict: "student_id,course_id" }
      )
      .select("*")
      .single();

    if (error) return NextResponse.json({ error: error.message }, { status: 400 });
    return NextResponse.json({ certificate: data }, { status: 201 });
  }

  const db = readLocalDb();
  const existing = db.certificates.find(
    (c) => c.studentId === student.id && c.courseId === course.id
  );
  if (existing) {
    existing.revokedAt = null;
    writeLocalDb(db);
    return NextResponse.json({ certificate: existing });
  }

  const cert = {
    id: `cert-${crypto.randomUUID()}`,
    schoolId: ctx.user.schoolId,
    studentId: student.id,
    courseId: course.id,
    certificateCode: certCode,
    studentNameSnapshot: student.fullName,
    schoolNameSnapshot: school.name,
    courseTitleSnapshot: course.title,
    completionPercentage: 100,
    issuedAt: new Date().toISOString(),
    revokedAt: null,
  };
  db.certificates.push(cert);
  writeLocalDb(db);
  return NextResponse.json({ certificate: cert }, { status: 201 });
}

export async function PATCH(req: NextRequest) {
  const ctx = await getAuthContext();
  const authErr = requireRoleResponse(ctx, ["admin"]);
  if (authErr || !ctx) return authErr!;

  let body: { certificateId?: string; revoke?: boolean };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON payload." }, { status: 400 });
  }

  if (!body.certificateId) {
    return NextResponse.json({ error: "certificateId is required." }, { status: 400 });
  }

  const revokedAt = body.revoke !== false ? new Date().toISOString() : null;

  if (isSupabaseDbEnabled()) {
    const supabase = createSupabaseAdminClient();
    await supabase
      .from("certificates")
      .update({ revoked_at: revokedAt })
      .eq("id", body.certificateId)
      .eq("school_id", ctx.user.schoolId);
    return NextResponse.json({ ok: true });
  }

  const db = readLocalDb();
  const cert = db.certificates.find(
    (c) => c.id === body.certificateId && c.schoolId === ctx.user.schoolId
  );
  if (!cert) return NextResponse.json({ error: "Certificate not found." }, { status: 404 });
  cert.revokedAt = revokedAt;
  writeLocalDb(db);
  return NextResponse.json({ ok: true });
}
