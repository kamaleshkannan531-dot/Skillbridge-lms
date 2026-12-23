import { NextRequest, NextResponse } from "next/server";
import { getAuthContext, requireRoleResponse } from "@/lib/auth/session";
import { readLocalDb, writeLocalDb } from "@/lib/db/demo-store";
import { updateModuleSchema } from "@/lib/validation";

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ moduleId: string }> }
) {
  const ctx = await getAuthContext();
  const authErr = requireRoleResponse(ctx, ["admin", "teacher"]);
  if (authErr || !ctx) return authErr!;

  const { moduleId } = await context.params;
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON payload." }, { status: 400 });
  }

  const parsed = updateModuleSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid module update." },
      { status: 400 }
    );
  }

  const db = readLocalDb();
  const mod = db.modules.find(
    (m) => m.id === moduleId && m.schoolId === ctx.user.schoolId
  );
  if (!mod) {
    return NextResponse.json({ error: "Module not found." }, { status: 404 });
  }

  if (parsed.data.title) mod.title = parsed.data.title;
  if (parsed.data.summary) mod.summary = parsed.data.summary;
  if (parsed.data.learningObjectives) mod.learningObjectives = parsed.data.learningObjectives;
  if (parsed.data.estimatedMinutes) mod.estimatedMinutes = parsed.data.estimatedMinutes;
  if (typeof parsed.data.isPublished === "boolean") mod.isPublished = parsed.data.isPublished;
  if (parsed.data.realLifeExamples) mod.realLifeExamples = parsed.data.realLifeExamples;
  if (parsed.data.practicalActivities) mod.practicalActivities = parsed.data.practicalActivities;
  if (parsed.data.studyNotes) mod.studyNotes = parsed.data.studyNotes;

  db.auditLogs.unshift({
    id: `audit-${Date.now()}`,
    schoolId: ctx.user.schoolId,
    actorId: ctx.user.id,
    actorRole: ctx.user.role,
    action: "UPDATE_CURRICULUM_MODULE",
    entityType: "module",
    entityId: mod.id,
    metadata: { title: mod.title },
    createdAt: new Date().toISOString(),
  });

  writeLocalDb(db);
  return NextResponse.json({ module: mod });
}
