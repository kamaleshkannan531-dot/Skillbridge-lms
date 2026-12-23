import { NextRequest, NextResponse } from "next/server";
import { getAuthContext } from "@/lib/auth/session";
import { readLocalDb } from "@/lib/db/demo-store";

export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const ctx = await getAuthContext();
  if (!ctx) {
    return NextResponse.json({ error: "Authentication required to download study materials." }, { status: 401 });
  }

  const { id } = await context.params;
  const db = readLocalDb();
  const material = db.studyMaterials.find(
    (m) => m.id === id && m.schoolId === ctx.user.schoolId
  );

  if (!material) {
    return NextResponse.json({ error: "Study material not found." }, { status: 404 });
  }

  return new NextResponse(material.contentText, {
    status: 200,
    headers: {
      "Content-Type": `${material.mimeType}; charset=utf-8`,
      "Content-Disposition": `attachment; filename="${material.fileName.replace(/[^a-zA-Z0-9._-]/g, "_")}"`,
      "X-Content-Type-Options": "nosniff",
    },
  });
}
