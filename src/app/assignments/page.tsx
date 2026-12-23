import Link from "next/link";
import { redirect } from "next/navigation";
import { ArrowRight, Calendar, CheckCircle2, Clock, FileSpreadsheet } from "lucide-react";
import { LmsShell } from "@/components/layout/lms-shell";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { getAuthContext } from "@/lib/auth/session";
import { loadSchoolSnapshot } from "@/lib/db/repository";
import { formatDate } from "@/lib/utils";

export const dynamic = "force-dynamic";

export default async function AssignmentsListPage() {
  const ctx = await getAuthContext();
  if (!ctx) redirect("/login");

  const db = await loadSchoolSnapshot(ctx.user.schoolId);
  const assignments = db.assignments.filter(
    (a) =>
      a.schoolId === ctx.user.schoolId &&
      a.isPublished &&
      (ctx.user.role !== "student" ||
        !a.targetGradeBand ||
        !ctx.user.gradeBand ||
        a.targetGradeBand === ctx.user.gradeBand)
  );

  const mySubmissions = new Map(
    db.submissions
      .filter((s) => s.studentId === ctx.user.id && s.schoolId === ctx.user.schoolId)
      .map((s) => [s.assignmentId, s])
  );

  return (
    <LmsShell user={ctx.user} schoolName={ctx.schoolName}>
      <div className="mx-auto max-w-6xl space-y-6">
        <div>
          <h1 className="text-2xl font-bold sm:text-3xl">Practical Assignments</h1>
          <p className="text-sm text-muted-foreground">
            Hands-on activities and reflections reviewed by your Career Development Skills teacher.
          </p>
        </div>

        <div className="grid gap-4 md:grid-cols-2">
          {assignments.map((asg) => {
            const sub = mySubmissions.get(asg.id);
            const mod = db.modules.find((m) => m.id === asg.moduleId);
            return (
              <Card key={asg.id} className="flex flex-col justify-between">
                <CardHeader className="space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <Badge variant="outline">
                      {mod ? `Module ${mod.orderIndex}: ${mod.title}` : "Course Task"}
                    </Badge>
                    {sub?.status === "graded" ? (
                      <Badge variant="success" className="gap-1">
                        <CheckCircle2 className="h-3 w-3" /> Graded: {sub.score}/{asg.maxMarks}
                      </Badge>
                    ) : sub?.status === "submitted" ? (
                      <Badge variant="secondary" className="gap-1">
                        <Clock className="h-3 w-3" /> Submitted
                      </Badge>
                    ) : (
                      <Badge variant="warning">Pending</Badge>
                    )}
                  </div>
                  <CardTitle className="text-lg">{asg.title}</CardTitle>
                  <CardDescription className="line-clamp-2">{asg.instructions}</CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="flex flex-wrap gap-4 text-xs text-muted-foreground">
                    <span className="flex items-center gap-1">
                      <FileSpreadsheet className="h-3.5 w-3.5" /> Max {asg.maxMarks} marks
                    </span>
                    <span className="flex items-center gap-1">
                      <Calendar className="h-3.5 w-3.5" /> Due {formatDate(asg.dueDate)}
                    </span>
                  </div>
                  <Button asChild variant={sub ? "outline" : "default"} className="w-full">
                    <Link href={`/assignments/${asg.id}`}>
                      {sub ? "View / Update Submission" : "Submit Assignment"}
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
