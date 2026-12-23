import { notFound, redirect } from "next/navigation";
import { LmsShell } from "@/components/layout/lms-shell";
import { AssessmentRunnerClient } from "@/components/lms/assessment-runner-client";
import { getAuthContext } from "@/lib/auth/session";
import { loadSchoolSnapshot } from "@/lib/db/repository";

export const dynamic = "force-dynamic";

export default async function AssessmentDetailPage({
  params,
}: {
  params: Promise<{ assessmentId: string }>;
}) {
  const ctx = await getAuthContext();
  if (!ctx) redirect("/login");

  const { assessmentId } = await params;
  const db = await loadSchoolSnapshot(ctx.user.schoolId);
  const assessment = db.assessments.find(
    (a) => a.id === assessmentId && a.schoolId === ctx.user.schoolId
  );

  if (!assessment) notFound();

  const pastAttempts = db.attempts
    .filter(
      (at) =>
        at.assessmentId === assessment.id &&
        at.studentId === ctx.user.id &&
        at.schoolId === ctx.user.schoolId
    )
    .sort((a, b) => b.attemptNumber - a.attemptNumber);

  return (
    <LmsShell user={ctx.user} schoolName={ctx.schoolName}>
      <AssessmentRunnerClient
        assessment={assessment}
        pastAttempts={pastAttempts}
        extraAccommodationMinutes={ctx.user.accommodationExtraMinutes ?? 0}
      />
    </LmsShell>
  );
}
