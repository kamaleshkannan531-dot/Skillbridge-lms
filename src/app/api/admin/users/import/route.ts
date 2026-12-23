import { NextRequest, NextResponse } from "next/server";
import { getAuthContext, requireRoleResponse } from "@/lib/auth/session";
import { createStudentAccountInDb } from "@/lib/db/lms-service";
import { loadSchoolSnapshot } from "@/lib/db/repository";
import type { GradeBand } from "@/types/lms";

export async function POST(req: NextRequest) {
  const ctx = await getAuthContext();
  const authErr = requireRoleResponse(ctx, ["admin"]);
  if (authErr || !ctx) return authErr!;

  let body: { csvText?: string };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON payload." }, { status: 400 });
  }

  if (!body.csvText || typeof body.csvText !== "string") {
    return NextResponse.json({ error: "csvText is required." }, { status: 400 });
  }

  const lines = body.csvText
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);

  if (lines.length === 0) {
    return NextResponse.json({ error: "CSV is empty." }, { status: 400 });
  }

  const db = await loadSchoolSnapshot(ctx.user.schoolId);
  const classes = db.classes.filter((c) => c.schoolId === ctx.user.schoolId);
  const sections = db.sections.filter((s) => s.schoolId === ctx.user.schoolId);

  const created: string[] = [];
  const errors: string[] = [];
  const startIdx = lines[0].toLowerCase().includes("email") ? 1 : 0;

  for (let i = startIdx; i < lines.length; i += 1) {
    const cols = lines[i].split(",").map((c) => c.trim().replace(/^"|"$/g, ""));
    const [fullName, email, admissionId, gradeStr, extraMinsStr] = cols;
    if (!fullName || !email || !admissionId) {
      errors.push(`Row ${i + 1}: missing fullName, email, or admissionId.`);
      continue;
    }

    const gradeNum = Number(gradeStr || 9);
    const cls = classes.find((c) => c.gradeNumber === gradeNum) ?? classes[0];
    const sec = cls ? sections.find((s) => s.classId === cls.id) : undefined;
    const band: GradeBand =
      gradeNum <= 8 ? "6-8" : gradeNum <= 10 ? "9-10" : "11-12";

    try {
      await createStudentAccountInDb(ctx.user, {
        fullName,
        email,
        role: "student",
        admissionOrStaffId: admissionId,
        classId: cls?.id ?? null,
        sectionId: sec?.id ?? null,
        gradeBand: band,
        accommodationExtraMinutes: Math.max(0, Number(extraMinsStr || 0) || 0),
        guardianConsentStatus: "verified",
      });
      created.push(email);
    } catch (err) {
      errors.push(`Row ${i + 1} (${email}): ${err instanceof Error ? err.message : "failed"}`);
    }
  }

  return NextResponse.json({
    importedCount: created.length,
    createdEmails: created,
    errors,
  });
}
