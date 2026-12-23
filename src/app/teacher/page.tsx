import { redirect } from "next/navigation";
import { LmsShell } from "@/components/layout/lms-shell";
import { TeacherDashboardClient } from "@/components/lms/teacher-dashboard-client";
import { getAuthContext } from "@/lib/auth/session";
import { getTeacherDashboardData } from "@/lib/db/lms-service";
import { loadSchoolSnapshot } from "@/lib/db/repository";
import type { Question, StudentAnswer } from "@/types/lms";

export const dynamic = "force-dynamic";

export default async function TeacherDashboardPage() {
  const ctx = await getAuthContext();
  if (!ctx) redirect("/login");
  if (ctx.user.role === "student") redirect("/dashboard");

  const data = await getTeacherDashboardData(ctx.user);
  const db = await loadSchoolSnapshot(ctx.user.schoolId);

  const attemptDetails: Record<
    string,
    Array<{ question: Question; answer?: StudentAnswer }>
  > = {};

  for (const att of data.pendingAttempts) {
    const qs = db.questions.filter((q) => q.assessmentId === att.assessmentId);
    const ans = db.studentAnswers.filter((sa) => sa.attemptId === att.id);
    attemptDetails[att.id] = qs.map((q) => ({
      question: q,
      answer: ans.find((a) => a.questionId === q.id),
    }));
  }

  return (
    <LmsShell user={ctx.user} schoolName={ctx.schoolName}>
      <TeacherDashboardClient
        students={data.students}
        pendingSubmissions={data.pendingSubmissions}
        pendingAttempts={data.pendingAttempts}
        attemptDetails={attemptDetails}
        modules={data.modules}
        lessons={db.lessons}
      />
    </LmsShell>
  );
}
