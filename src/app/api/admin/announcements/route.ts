import { NextRequest, NextResponse } from "next/server";
import { getAuthContext, requireRoleResponse } from "@/lib/auth/session";
import { createAnnouncementInDb } from "@/lib/db/mutations";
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

  const announcement = await createAnnouncementInDb(ctx.user, {
    title: parsed.data.title,
    body: parsed.data.body,
    audienceRole: parsed.data.audienceRole ?? null,
    isPinned: parsed.data.isPinned,
  });

  return NextResponse.json({ announcement }, { status: 201 });
}
