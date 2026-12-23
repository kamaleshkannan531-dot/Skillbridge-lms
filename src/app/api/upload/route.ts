import { NextRequest, NextResponse } from "next/server";
import crypto from "crypto";
import { getAuthContext } from "@/lib/auth/session";
import { isSupabaseDbEnabled } from "@/lib/db/repository";
import { checkRateLimit } from "@/lib/security/rate-limit";
import { createSupabaseAdminClient } from "@/lib/supabase/server";

const ALLOWED_MIME = new Set([
  "application/pdf",
  "image/png",
  "image/jpeg",
  "text/plain",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  "application/vnd.openxmlformats-officedocument.presentationml.presentation",
]);

export async function POST(req: NextRequest) {
  const ctx = await getAuthContext();
  if (!ctx) {
    return NextResponse.json({ error: "Authentication required." }, { status: 401 });
  }

  const rl = checkRateLimit(`upload:${ctx.user.id}`, 15, 60_000);
  if (!rl.allowed) {
    return NextResponse.json(
      { error: `Upload rate limit reached. Retry in ${rl.retryAfterSeconds}s.` },
      { status: 429 }
    );
  }

  const formData = await req.formData();
  const file = formData.get("file");
  const bucketInput = String(formData.get("bucket") || "assignment-submissions");

  if (!(file instanceof File)) {
    return NextResponse.json({ error: "No file uploaded." }, { status: 400 });
  }

  if (file.size > 10 * 1024 * 1024) {
    return NextResponse.json({ error: "File exceeds 10 MB limit." }, { status: 400 });
  }

  if (!ALLOWED_MIME.has(file.type)) {
    return NextResponse.json(
      { error: "Unsupported file type. Allowed: PDF, DOCX, PPTX, TXT, PNG, JPG." },
      { status: 400 }
    );
  }

  const bucket =
    bucketInput === "study-materials" && (ctx.user.role === "teacher" || ctx.user.role === "admin")
      ? "study-materials"
      : "assignment-submissions";

  const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, "_");
  const storagePath = `${ctx.user.schoolId}/${ctx.user.id}/${crypto.randomUUID()}-${safeName}`;

  if (isSupabaseDbEnabled()) {
    const supabase = createSupabaseAdminClient();
    const bytes = new Uint8Array(await file.arrayBuffer());
    const { error } = await supabase.storage
      .from(bucket)
      .upload(storagePath, bytes, { contentType: file.type, upsert: false });

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json({
      fileName: safeName,
      storagePath,
      bucket,
      attachmentUrl: `/api/materials/${encodeURIComponent(storagePath)}?bucket=${bucket}`,
    });
  }

  return NextResponse.json({
    fileName: safeName,
    storagePath,
    bucket,
    attachmentUrl: null,
  });
}
