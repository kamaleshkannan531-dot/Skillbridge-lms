import { NextRequest, NextResponse } from "next/server";
import { getAuthContext } from "@/lib/auth/session";
import { generateCertificatePdf } from "@/lib/certificates/generator";
import { readLocalDb } from "@/lib/db/demo-store";

export async function GET(
  req: NextRequest,
  context: { params: Promise<{ certificateId: string }> }
) {
  const ctx = await getAuthContext();
  if (!ctx) {
    return NextResponse.json({ error: "Authentication required." }, { status: 401 });
  }

  const { certificateId } = await context.params;
  const db = readLocalDb();
  const cert = db.certificates.find(
    (c) =>
      (c.id === certificateId || c.certificateCode === certificateId) &&
      c.schoolId === ctx.user.schoolId &&
      !c.revokedAt
  );

  if (!cert) {
    return NextResponse.json({ error: "Certificate not found." }, { status: 404 });
  }

  // Students can only download their own certificate; teachers/admins can download within their school
  if (ctx.user.role === "student" && cert.studentId !== ctx.user.id) {
    return NextResponse.json({ error: "Forbidden." }, { status: 403 });
  }

  const origin = req.nextUrl.origin || process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000";
  const verificationUrl = `${origin}/verify/${cert.certificateCode}`;

  const pdfBytes = await generateCertificatePdf({
    certificateCode: cert.certificateCode,
    studentName: cert.studentNameSnapshot,
    schoolName: cert.schoolNameSnapshot,
    courseTitle: cert.courseTitleSnapshot,
    issuedAt: cert.issuedAt,
    verificationUrl,
  });

  return new NextResponse(Buffer.from(pdfBytes), {
    status: 200,
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `attachment; filename="SkillBridge-Certificate-${cert.certificateCode}.pdf"`,
      "Cache-Control": "no-store",
    },
  });
}
