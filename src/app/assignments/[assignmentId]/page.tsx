import { notFound, redirect } from "next/navigation";
import { LmsShell } from "@/components/layout/lms-shell";
import { AssignmentSubmissionClient } from "@/components/lms/assignment-submission-client";
import { getAuthContext } from "@/lib/auth/session";
import { loadSchoolSnapshot } from "@/lib/db/repository";

export const dynamic = "force-dynamic";

export default async function AssignmentDetailPage({
  params,
}: {
  params: Promise<{ assignmentId: string }>;
}) {
  const ctx = await getAuthContext();
  if (!ctx) redirect("/login");

  const { assignmentId } = await params;
  const db = await loadSchoolSnapshot(ctx.user.schoolId);
  const assignment = db.assignments.find(
    (a) => a.id === assignmentId && a.schoolId === ctx.user.schoolId
  );
  if (!assignment) notFound();

  const existingSubmission =
    db.submissions.find(
      (s) => s.assignmentId === assignment.id && s.studentId === ctx.user.id
    ) ?? null;

  return (
    <LmsShell user={ctx.user} schoolName={ctx.schoolName}>
      <AssignmentSubmissionClient
        assignment={assignment}
        existingSubmission={existingSubmission}
      />
    </LmsShell>
  );
}
