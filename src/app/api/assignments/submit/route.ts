import { NextRequest, NextResponse } from "next/server";
import { getAuthContext, requireRoleResponse } from "@/lib/auth/session";
import { upsertSubmissionInDb } from "@/lib/db/mutations";
import { loadSchoolSnapshot } from "@/lib/db/repository";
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

  const db = await loadSchoolSnapshot(ctx.user.schoolId);
  const assignment = db.assignments.find(
    (a) => a.id === parsed.data.assignmentId && a.schoolId === ctx.user.schoolId
  );
  if (!assignment) {
    return NextResponse.json({ error: "Assignment not found in your school." }, { status: 404 });
  }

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

  await upsertSubmissionInDb(ctx.user, parsed.data);
  return NextResponse.json({ ok: true, submittedAt: new Date().toISOString() });
}
