import { NextRequest, NextResponse } from "next/server";
import crypto from "crypto";
import { getAuthContext, requireRoleResponse } from "@/lib/auth/session";
import { readLocalDb, writeLocalDb } from "@/lib/db/demo-store";
import { checkRateLimit } from "@/lib/security/rate-limit";
import { submitAssignmentSchema } from "@/lib/validation";

export async function POST(req: NextRequest) {
  const ctx = await getAuthContext();
  const authErr = requireRoleResponse(ctx, ["student", "teacher", "admin"]);
  if (authErr || !ctx) return authErr!;

  const rl = checkRateLimit(`submit:${ctx.user.id}`, 10, 60_000);
  if (!rl.allowed) {
    return NextResponse.json(
      { error: `Rate limit reached. Try again in ${rl.retryAfterSeconds}s.` },
      { status: 429 }
    );
  }

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON payload." }, { status: 400 });
  }

  const parsed = submitAssignmentSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid submission." },
      { status: 400 }
    );
  }

  const db = readLocalDb();
  const assignment = db.assignments.find(
    (a) => a.id === parsed.data.assignmentId && a.schoolId === ctx.user.schoolId
  );
  if (!assignment) {
    return NextResponse.json({ error: "Assignment not found in your school." }, { status: 404 });
  }

  // Validate attachment filename extension if provided
  if (parsed.data.attachmentName) {
    const ext = parsed.data.attachmentName.split(".").pop()?.toLowerCase() ?? "";
    const allowedExt = new Set(["pdf", "docx", "txt", "png", "jpg", "jpeg"]);
    if (!allowedExt.has(ext)) {
      return NextResponse.json(
        { error: "Unsupported file type. Allowed: PDF, DOCX, TXT, PNG, JPG." },
        { status: 400 }
      );
    }
  }

  const now = new Date().toISOString();
  const existing = db.submissions.find(
    (s) => s.assignmentId === assignment.id && s.studentId === ctx.user.id
  );

  if (existing) {
    existing.submissionText = parsed.data.submissionText;
    existing.attachmentName = parsed.data.attachmentName ?? existing.attachmentName ?? null;
    existing.attachmentUrl = parsed.data.attachmentUrl ?? existing.attachmentUrl ?? null;
    existing.status = "submitted";
    existing.submittedAt = now;
  } else {
    db.submissions.push({
      id: `sub-${crypto.randomUUID()}`,
      schoolId: ctx.user.schoolId,
      assignmentId: assignment.id,
      studentId: ctx.user.id,
      submissionText: parsed.data.submissionText,
      attachmentName: parsed.data.attachmentName ?? null,
      attachmentUrl: parsed.data.attachmentUrl ?? null,
      status: "submitted",
      submittedAt: now,
      score: null,
      teacherFeedback: null,
      gradedBy: null,
      gradedAt: null,
    });
  }

  writeLocalDb(db);
  return NextResponse.json({ ok: true, submittedAt: now });
}
