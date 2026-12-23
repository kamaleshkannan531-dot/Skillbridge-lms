import { NextRequest, NextResponse } from "next/server";
import { getAuthContext, requireRoleResponse } from "@/lib/auth/session";
import { createAssessmentInDb } from "@/lib/db/mutations";
import { createAssessmentSchema } from "@/lib/validation";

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

  const parsed = createAssessmentSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid assessment data." },
      { status: 400 }
    );
  }

  const created = await createAssessmentInDb(ctx.user, parsed.data);
  if (!created) {
    return NextResponse.json({ error: "Course not found." }, { status: 404 });
  }

  return NextResponse.json({ assessment: created }, { status: 201 });
}
