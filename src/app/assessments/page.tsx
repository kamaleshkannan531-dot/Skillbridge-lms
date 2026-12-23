import Link from "next/link";
import { redirect } from "next/navigation";
import { ArrowRight, CheckCircle2, ClipboardCheck, Clock, ShieldCheck } from "lucide-react";
import { LmsShell } from "@/components/layout/lms-shell";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { getAuthContext } from "@/lib/auth/session";
import { loadSchoolSnapshot } from "@/lib/db/repository";

export const dynamic = "force-dynamic";

export default async function AssessmentsListPage() {
  const ctx = await getAuthContext();
  if (!ctx) redirect("/login");

  const db = await loadSchoolSnapshot(ctx.user.schoolId);
  const assessments = db.assessments.filter(
    (a) =>
      a.schoolId === ctx.user.schoolId &&
      a.isPublished &&
      (ctx.user.role !== "student" ||
        !a.targetGradeBand ||
        !ctx.user.gradeBand ||
        a.targetGradeBand === ctx.user.gradeBand)
  );

  const myAttempts = db.attempts.filter(
    (at) => at.studentId === ctx.user.id && at.schoolId === ctx.user.schoolId
  );

  return (
    <LmsShell user={ctx.user} schoolName={ctx.schoolName}>
      <div className="mx-auto max-w-6xl space-y-6">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="text-2xl font-bold sm:text-3xl">Quizzes & Assessments</h1>
            <p className="text-sm text-muted-foreground">
              Timed skill checks with automatic saving, objective grading, and teacher-reviewed reflections.
            </p>
          </div>
          {ctx.user.accommodationExtraMinutes > 0 && (
            <Badge variant="success" className="w-fit gap-1.5 px-3 py-1">
              <ShieldCheck className="h-3.5 w-3.5" />
              Accommodation Active: +{ctx.user.accommodationExtraMinutes} mins extra time
            </Badge>
          )}
        </div>

        <div className="grid gap-4 md:grid-cols-2">
          {assessments.map((asmt) => {
            const attempts = myAttempts
              .filter((at) => at.assessmentId === asmt.id)
              .sort((a, b) => b.attemptNumber - a.attemptNumber);
            const best = attempts.reduce(
              (top, cur) => (cur.percentage > top ? cur.percentage : top),
              0
            );
            const hasPassed = attempts.some((at) => at.passed);
            const inProgress = attempts.find((at) => at.status === "in_progress");
            const remaining = Math.max(0, asmt.maxAttempts - attempts.length);

            return (
              <Card key={asmt.id} className="flex flex-col justify-between">
                <CardHeader className="space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <Badge variant={asmt.isFinalExam ? "default" : "secondary"}>
                      {asmt.isFinalExam ? "Final Assessment" : "Module Quiz"}
                    </Badge>
                    {hasPassed ? (
                      <Badge variant="success" className="gap-1">
                        <CheckCircle2 className="h-3 w-3" /> Passed ({best}%)
                      </Badge>
                    ) : attempts.length > 0 ? (
                      <Badge variant="warning">Best: {best}%</Badge>
                    ) : (
                      <Badge variant="outline">Not Attempted</Badge>
                    )}
                  </div>
                  <CardTitle className="text-lg">{asmt.title}</CardTitle>
                  <CardDescription>{asmt.description}</CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="flex flex-wrap gap-4 text-xs text-muted-foreground">
                    <span className="flex items-center gap-1">
                      <Clock className="h-3.5 w-3.5" /> {asmt.durationMinutes} mins
                      {ctx.user.accommodationExtraMinutes > 0
                        ? ` (+${ctx.user.accommodationExtraMinutes}m)`
                        : ""}
                    </span>
                    <span className="flex items-center gap-1">
                      <ClipboardCheck className="h-3.5 w-3.5" /> {asmt.totalMarks} marks (Pass:{" "}
                      {asmt.passingMarks})
                    </span>
                    <span>
                      Attempts: {attempts.length}/{asmt.maxAttempts}
                    </span>
                  </div>
                  <Button
                    asChild
                    className="w-full"
                    variant={inProgress ? "accent" : remaining > 0 ? "default" : "outline"}
                  >
                    <Link href={`/assessments/${asmt.id}`}>
                      {inProgress
                        ? "Resume In-Progress Attempt"
                        : remaining > 0
                        ? attempts.length > 0
                          ? "Retake Assessment"
                          : "Start Assessment"
                        : "View Attempt Results"}
                      <ArrowRight className="h-4 w-4" />
                    </Link>
                  </Button>
                </CardContent>
              </Card>
            );
          })}
        </div>
      </div>
    </LmsShell>
  );
}
