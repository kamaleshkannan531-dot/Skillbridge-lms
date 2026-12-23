import { NextRequest, NextResponse } from "next/server";
import crypto from "crypto";
import { getAuthContext, requireRoleResponse } from "@/lib/auth/session";
import { readLocalDb, writeLocalDb } from "@/lib/db/demo-store";
import { createAssignmentSchema } from "@/lib/validation";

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

  const parsed = createAssignmentSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid assignment payload." },
      { status: 400 }
    );
  }

  const db = readLocalDb();
  const course = db.courses.find((c) => c.schoolId === ctx.user.schoolId);
  if (!course) {
    return NextResponse.json({ error: "Course not found." }, { status: 404 });
  }

  const newAssignment = {
    id: `asg-${crypto.randomUUID()}`,
    schoolId: ctx.user.schoolId,
    courseId: course.id,
    moduleId: parsed.data.moduleId,
    title: parsed.data.title,
    instructions: parsed.data.instructions,
    rubric: parsed.data.rubric ?? "Clarity, Relevance, and Practical Effort",
    targetGradeBand: parsed.data.targetGradeBand ?? null,
    maxMarks: parsed.data.maxMarks,
    dueDate: parsed.data.dueDate || null,
    isPublished: true,
  };

  db.assignments.push(newAssignment);
  writeLocalDb(db);
  return NextResponse.json({ assignment: newAssignment }, { status: 201 });
}
