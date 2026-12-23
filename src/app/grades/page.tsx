import { redirect } from "next/navigation";
import { GraduationCap } from "lucide-react";
import { LmsShell } from "@/components/layout/lms-shell";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { getAuthContext } from "@/lib/auth/session";
import { loadSchoolSnapshot } from "@/lib/db/repository";
import { formatDate } from "@/lib/utils";

export const dynamic = "force-dynamic";

export default async function GradesPage() {
  const ctx = await getAuthContext();
  if (!ctx) redirect("/login");

  const db = await loadSchoolSnapshot(ctx.user.schoolId);
  const grades = db.grades
    .filter((g) => g.studentId === ctx.user.id && g.schoolId === ctx.user.schoolId)
    .sort((a, b) => new Date(b.gradedAt).getTime() - new Date(a.gradedAt).getTime());

  const avgPct =
    grades.length > 0
      ? Math.round(grades.reduce((acc, g) => acc + g.percentage, 0) / grades.length)
      : 0;

  return (
    <LmsShell user={ctx.user} schoolName={ctx.schoolName}>
      <div className="mx-auto max-w-5xl space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold sm:text-3xl">My Grades & Feedback</h1>
            <p className="text-sm text-muted-foreground">
              Detailed marks and educator feedback across quizzes and practical assignments.
            </p>
          </div>
          <Badge variant="secondary" className="gap-1.5 px-3 py-1.5 text-sm">
            <GraduationCap className="h-4 w-4" /> Average: {avgPct}%
          </Badge>
        </div>

        <Card>
          <CardHeader>
            <CardTitle className="text-lg">Gradebook Entries</CardTitle>
            <CardDescription>{grades.length} evaluated items recorded</CardDescription>
          </CardHeader>
          <CardContent>
            {grades.length === 0 ? (
              <p className="py-6 text-center text-sm text-muted-foreground">
                No graded items yet. Complete a module quiz or submit an assignment to see your results here.
              </p>
            ) : (
              <div className="space-y-3">
                {grades.map((g) => (
                  <div key={g.id} className="rounded-xl border p-4 space-y-2">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <p className="font-semibold">{g.title}</p>
                        <p className="text-xs text-muted-foreground capitalize">
                          {g.sourceType} • Graded on {formatDate(g.gradedAt)}
                        </p>
                      </div>
                      <Badge variant={g.percentage >= 60 ? "success" : "warning"}>
                        {g.score} / {g.maxScore} ({g.percentage}%)
                      </Badge>
                    </div>
                    {g.feedback && (
                      <p className="rounded-lg bg-muted/50 p-3 text-xs text-muted-foreground">
                        <strong>Feedback:</strong> {g.feedback}
                      </p>
                    )}
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </LmsShell>
  );
}
