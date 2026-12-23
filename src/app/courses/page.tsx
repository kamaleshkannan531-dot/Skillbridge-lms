import Link from "next/link";
import { redirect } from "next/navigation";
import { ArrowRight, BookOpen, CheckCircle2, Layers } from "lucide-react";
import { LmsShell } from "@/components/layout/lms-shell";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { getAuthContext } from "@/lib/auth/session";
import { getStudentDashboardData } from "@/lib/db/lms-service";
import { loadSchoolSnapshot } from "@/lib/db/repository";

export const dynamic = "force-dynamic";

export default async function MyCoursesPage() {
  const ctx = await getAuthContext();
  if (!ctx) redirect("/login");

  const db = await loadSchoolSnapshot(ctx.user.schoolId);
  const courses = db.courses.filter((c) => c.schoolId === ctx.user.schoolId && c.isPublished);
  const summary = await getStudentDashboardData(ctx.user);

  return (
    <LmsShell user={ctx.user} schoolName={ctx.schoolName}>
      <div className="mx-auto max-w-6xl space-y-6">
        <div>
          <h1 className="text-2xl font-bold sm:text-3xl">My Course</h1>
          <p className="text-sm text-muted-foreground">
            Your enrolled Career Development Skills program for Classes 6–12.
          </p>
        </div>

        <div className="grid gap-6 md:grid-cols-2">
          {courses.map((course) => {
            const moduleCount = db.modules.filter(
              (m) => m.courseId === course.id && m.isPublished
            ).length;
            return (
              <Card key={course.id} className="flex flex-col justify-between border-t-4 border-t-primary">
                <CardHeader className="space-y-3">
                  <div className="flex items-center justify-between">
                    <Badge variant="secondary">{course.code}</Badge>
                    <Badge variant="success">Enrolled</Badge>
                  </div>
                  <CardTitle className="text-xl">{course.title}</CardTitle>
                  <CardDescription>{course.subtitle}</CardDescription>
                  <p className="text-sm text-muted-foreground leading-relaxed">
                    {course.description}
                  </p>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between text-xs font-medium">
                      <span>Completion Progress</span>
                      <span>{summary.overallCompletionPercentage}%</span>
                    </div>
                    <Progress value={summary.overallCompletionPercentage} />
                  </div>
                  <div className="flex flex-wrap gap-4 text-xs text-muted-foreground">
                    <span className="flex items-center gap-1">
                      <Layers className="h-3.5 w-3.5 text-secondary" /> {moduleCount} Modules
                    </span>
                    <span className="flex items-center gap-1">
                      <BookOpen className="h-3.5 w-3.5 text-secondary" /> {summary.totalLessonsCount} Lessons
                    </span>
                    <span className="flex items-center gap-1">
                      <CheckCircle2 className="h-3.5 w-3.5 text-accent" /> {course.passingPercentage}% Pass Mark
                    </span>
                  </div>
                  <div className="flex flex-wrap gap-2 pt-2">
                    <Button asChild>
                      <Link href={`/courses/${course.id}`}>
                        Open Curriculum <ArrowRight className="h-4 w-4" />
                      </Link>
                    </Button>
                    {summary.continueLearning && (
                      <Button asChild variant="outline">
                        <Link
                          href={`/courses/${course.id}/modules/${summary.continueLearning.moduleId}/lessons/${summary.continueLearning.lessonId}`}
                        >
                          Continue Learning
                        </Link>
                      </Button>
                    )}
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
