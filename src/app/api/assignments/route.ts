import { NextRequest, NextResponse } from "next/server";
import { getAuthContext, requireRoleResponse } from "@/lib/auth/session";
import { createAssignmentInDb } from "@/lib/db/mutations";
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

  const created = await createAssignmentInDb(ctx.user, parsed.data);
  if (!created) {
    return NextResponse.json({ error: "Course not found." }, { status: 404 });
  }

  return NextResponse.json({ assignment: created }, { status: 201 });
}
