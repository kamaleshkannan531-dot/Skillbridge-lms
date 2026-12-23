import { NextRequest, NextResponse } from "next/server";
import { getAuthContext } from "@/lib/auth/session";
import { readLocalDb } from "@/lib/db/demo-store";
import { loadSchoolSnapshot, isSupabaseDbEnabled } from "@/lib/db/repository";
import { createSupabaseAdminClient } from "@/lib/supabase/server";

export async function GET(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const ctx = await getAuthContext();
  if (!ctx) {
    return NextResponse.json(
      { error: "Authentication required to download study materials." },
      { status: 401 }
    );
  }

  const { id } = await context.params;
  const bucket = req.nextUrl.searchParams.get("bucket");

  if (isSupabaseDbEnabled()) {
    // If referencing a Supabase Storage path prefixed by <schoolId>/...
    if (bucket && (bucket === "study-materials" || bucket === "assignment-submissions")) {
      const decodedPath = decodeURIComponent(id);
      if (!decodedPath.startsWith(`${ctx.user.schoolId}/`)) {
        return NextResponse.json({ error: "Forbidden." }, { status: 403 });
      }
      const supabase = createSupabaseAdminClient();
      const { data, error } = await supabase.storage.from(bucket).download(decodedPath);
      if (!error && data) {
        const buffer = Buffer.from(await data.arrayBuffer());
        const fileName = decodedPath.split("/").pop() || "material";
        return new NextResponse(buffer, {
          status: 200,
          headers: {
            "Content-Type": data.type || "application/octet-stream",
            "Content-Disposition": `attachment; filename="${fileName.replace(/[^a-zA-Z0-9._-]/g, "_")}"`,
            "X-Content-Type-Options": "nosniff",
          },
        });
      }
    }

    // Generate study notes dynamically from PostgreSQL lesson + module content
    const snapshot = await loadSchoolSnapshot(ctx.user.schoolId);
    const lesson = snapshot.lessons.find((l) => l.id === id);
    const mod = lesson ? snapshot.modules.find((m) => m.id === lesson.moduleId) : null;
    if (!lesson || !mod) {
      return NextResponse.json({ error: "Study material not found." }, { status: 404 });
    }

    const content = `SkillBridge LMS Study Notes\nModule ${mod.orderIndex}: ${mod.title}\nLesson: ${lesson.title}\n\nLearning Objectives:\n${mod.learningObjectives.map((o) => `- ${o}`).join("\n")}\n\nClass 6-8 Summary:\n${mod.studyNotes["6-8"]}\n\nClass 9-10 Summary:\n${mod.studyNotes["9-10"]}\n\nClass 11-12 Summary:\n${mod.studyNotes["11-12"]}\n`;
    const fileName = (lesson.attachmentName || `Module-${mod.orderIndex}-Notes.txt`).replace(
      /[^a-zA-Z0-9._-]/g,
      "_"
    );
    return new NextResponse(content, {
      status: 200,
      headers: {
        "Content-Type": "text/plain; charset=utf-8",
        "Content-Disposition": `attachment; filename="${fileName}"`,
        "X-Content-Type-Options": "nosniff",
      },
    });
  }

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
