import { NextResponse } from "next/server";
import { getAuthContext, requireRoleResponse } from "@/lib/auth/session";
import { getTeacherDashboardData } from "@/lib/db/lms-service";
import { csvEscape } from "@/lib/utils";

export async function GET() {
  const ctx = await getAuthContext();
  const authErr = requireRoleResponse(ctx, ["teacher", "admin"]);
  if (authErr || !ctx) return authErr!;

  const data = await getTeacherDashboardData(ctx.user);
  const header = [
    "Admission ID",
    "Student Name",
    "Class",
    "Section",
    "Grade Band",
    "Course Completion (%)",
    "Average Score (%)",
  ].join(",");

  const rows = data.students.map((s) =>
    [
      csvEscape(s.admissionId),
      csvEscape(s.fullName),
      csvEscape(s.className),
      csvEscape(s.sectionName),
      csvEscape(s.gradeBand),
      csvEscape(s.completionPct),
      csvEscape(s.avgScore),
    ].join(",")
  );

  const csv = [header, ...rows].join("\n");
  return new NextResponse(csv, {
    status: 200,
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="skillbridge-class-report.csv"`,
    },
  });
}
