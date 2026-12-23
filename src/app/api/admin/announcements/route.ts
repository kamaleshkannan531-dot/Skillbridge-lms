import { NextRequest, NextResponse } from "next/server";
import crypto from "crypto";
import { getAuthContext, requireRoleResponse } from "@/lib/auth/session";
import { readLocalDb, writeLocalDb } from "@/lib/db/demo-store";
import { createAnnouncementSchema } from "@/lib/validation";

export async function POST(req: NextRequest) {
  const ctx = await getAuthContext();
  const authErr = requireRoleResponse(ctx, ["admin", "teacher"]);
  if (authErr || !ctx) return authErr!;

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON payload." }, { status: 400 });
  }

  const parsed = createAnnouncementSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid announcement data." },
      { status: 400 }
    );
  }

  const db = readLocalDb();
  const announcement = {
    id: `ann-${crypto.randomUUID()}`,
    schoolId: ctx.user.schoolId,
    title: parsed.data.title,
    body: parsed.data.body,
    audienceRole: parsed.data.audienceRole ?? null,
    sectionId: null,
    isPinned: parsed.data.isPinned,
    publishedBy: ctx.user.id,
    publishedAt: new Date().toISOString(),
  };

  db.announcements.unshift(announcement);
  writeLocalDb(db);

  return NextResponse.json({ announcement }, { status: 201 });
}
