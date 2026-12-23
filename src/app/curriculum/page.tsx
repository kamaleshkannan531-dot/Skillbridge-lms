import Link from "next/link";
import { redirect } from "next/navigation";
import { ArrowRight, CheckCircle2, Clock, FileSpreadsheet, HelpCircle } from "lucide-react";
import { LmsShell } from "@/components/layout/lms-shell";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { getAuthContext } from "@/lib/auth/session";
import { loadSchoolSnapshot } from "@/lib/db/repository";

export const dynamic = "force-dynamic";

export async function CurriculumView({ courseId }: { courseId?: string }) {
  const ctx = await getAuthContext();
  if (!ctx) redirect("/login");

  const db = await loadSchoolSnapshot(ctx.user.schoolId);
  const course = courseId
    ? db.courses.find((c) => c.id === courseId && c.schoolId === ctx.user.schoolId)
    : db.courses.find((c) => c.schoolId === ctx.user.schoolId && c.isPublished);

  if (!course) {
    redirect("/courses");
  }

  const modules = db.modules
    .filter((m) => m.courseId === course.id && m.schoolId === ctx.user.schoolId && m.isPublished)
    .sort((a, b) => a.orderIndex - b.orderIndex);

  const completedLessonIds = new Set(
    db.lessonProgress
      .filter((lp) => lp.studentId === ctx.user.id && lp.isCompleted)
      .map((lp) => lp.lessonId)
  );

  const totalLessons = db.lessons.filter(
    (l) => l.schoolId === ctx.user.schoolId && modules.some((m) => m.id === l.moduleId)
  );
  const overallPct =
    totalLessons.length > 0
      ? Math.round(
          (totalLessons.filter((l) => completedLessonIds.has(l.id)).length / totalLessons.length) * 100
        )
      : 0;

  return (
    <LmsShell user={ctx.user} schoolName={ctx.schoolName}>
      <div className="mx-auto max-w-6xl space-y-6">
        <div className="flex flex-col gap-4 rounded-2xl border bg-card p-6 sm:flex-row sm:items-center sm:justify-between">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <Badge variant="secondary">{course.code}</Badge>
              {ctx.user.gradeBand && <Badge variant="outline">Classes {ctx.user.gradeBand}</Badge>}
            </div>
            <h1 className="text-2xl font-bold sm:text-3xl">{course.title} — Curriculum</h1>
            <p className="text-sm text-muted-foreground">
              15 progressive modules covering communication, reasoning, leadership, digital AI literacy, and career readiness.
            </p>
          </div>
          <div className="w-full sm:w-56 space-y-1.5">
            <div className="flex justify-between text-xs font-medium">
              <span>Course Completion</span>
              <span>{overallPct}%</span>
            </div>
            <Progress value={overallPct} />
          </div>
        </div>

        <div className="grid gap-4">
          {modules.map((mod) => {
            const modLessons = db.lessons
              .filter((l) => l.moduleId === mod.id && l.isPublished)
              .sort((a, b) => a.orderIndex - b.orderIndex);
            const doneCount = modLessons.filter((l) => completedLessonIds.has(l.id)).length;
            const modDone = modLessons.length > 0 && doneCount === modLessons.length;
            const modPct = modLessons.length > 0 ? Math.round((doneCount / modLessons.length) * 100) : 0;

            const modQuiz = db.assessments.find((a) => a.moduleId === mod.id && a.isPublished);
            const modAssignment = db.assignments.find((a) => a.moduleId === mod.id && a.isPublished);

            return (
              <Card key={mod.id} className="transition-shadow hover:shadow-md">
                <CardHeader className="pb-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <Badge variant={modDone ? "success" : "default"}>
                        Module {mod.orderIndex}
                      </Badge>
                      <span className="flex items-center gap-1 text-xs text-muted-foreground">
                        <Clock className="h-3.5 w-3.5" /> {mod.estimatedMinutes} mins
                      </span>
                    </div>
                    <Badge variant={modDone ? "success" : "outline"}>
                      {modDone ? (
                        <span className="flex items-center gap-1">
                          <CheckCircle2 className="h-3.5 w-3.5" /> Completed
                        </span>
                      ) : (
                        `${doneCount}/${modLessons.length} lessons`
                      )}
                    </Badge>
                  </div>
                  <CardTitle className="pt-2 text-lg">{mod.title}</CardTitle>
                  <CardDescription>{mod.summary}</CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  <Progress value={modPct} />
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="flex flex-wrap gap-2 text-xs text-muted-foreground">
                      <span>{mod.learningObjectives.length} learning objectives</span>
                      {modQuiz && (
                        <span className="flex items-center gap-1 text-secondary">
                          • <HelpCircle className="h-3.5 w-3.5" /> Interactive Quiz
                        </span>
                      )}
                      {modAssignment && (
                        <span className="flex items-center gap-1 text-accent">
                          • <FileSpreadsheet className="h-3.5 w-3.5" /> Practical Assignment
                        </span>
                      )}
                    </div>
                    <div className="flex flex-wrap gap-2">
                      {modQuiz && (
                        <Button asChild variant="outline" size="sm">
                          <Link href={`/assessments/${modQuiz.id}`}>Quiz</Link>
                        </Button>
                      )}
                      <Button asChild size="sm">
                        <Link href={`/modules/${mod.id}`}>
                          Open Module <ArrowRight className="h-3.5 w-3.5" />
                        </Link>
                      </Button>
                    </div>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      </div>
    </LmsShell>
  );
}

export default async function CurriculumPage() {
  return <CurriculumView />;
}
