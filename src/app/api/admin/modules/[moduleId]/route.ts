import { NextRequest, NextResponse } from "next/server";
import { getAuthContext, requireRoleResponse } from "@/lib/auth/session";
import { updateModuleInDb } from "@/lib/db/mutations";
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

  const mod = await updateModuleInDb(ctx.user, moduleId, parsed.data);
  if (!mod) {
    return NextResponse.json({ error: "Module not found." }, { status: 404 });
  }

  return NextResponse.json({ module: mod });
}
