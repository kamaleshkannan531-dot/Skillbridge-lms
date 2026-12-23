import Link from "next/link";
import { redirect } from "next/navigation";
import {
  ArrowRight,
  Award,
  BookOpen,
  CalendarClock,
  CheckCircle2,
  ClipboardCheck,
  FileSpreadsheet,
  Megaphone,
  PlayCircle,
  Sparkles,
} from "lucide-react";
import { WeeklyActivityChart } from "@/components/charts/weekly-activity-chart";
import { LmsShell } from "@/components/layout/lms-shell";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { getAuthContext } from "@/lib/auth/session";
import { getStudentDashboardData } from "@/lib/db/lms-service";
import { formatDate } from "@/lib/utils";

export const dynamic = "force-dynamic";

export default async function StudentDashboardPage() {
  const ctx = await getAuthContext();
  if (!ctx) {
    redirect("/login");
  }
  if (ctx.user.role === "admin") {
    redirect("/admin");
  }
  if (ctx.user.role === "teacher") {
    redirect("/teacher");
  }

  const data = await getStudentDashboardData(ctx.user);

  return (
    <LmsShell user={ctx.user} schoolName={ctx.schoolName}>
      <div className="mx-auto max-w-7xl space-y-6 animate-fade-up">
        {/* Welcome Banner & Continue Learning CTA */}
        <div className="flex flex-col gap-4 rounded-2xl border bg-gradient-to-r from-brand-navy via-brand-navy to-brand-blue p-6 text-white shadow-md lg:flex-row lg:items-center lg:justify-between">
          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center gap-2">
              <Badge className="bg-white/15 text-white border-white/20">
                ID: {ctx.user.admissionOrStaffId}
              </Badge>
              {ctx.user.gradeBand && (
                <Badge className="bg-emerald-400/20 text-emerald-100 border-emerald-300/30">
                  Classes {ctx.user.gradeBand} Track
                </Badge>
              )}
            </div>
            <h1 className="text-2xl font-bold sm:text-3xl">
              Welcome back, {ctx.user.fullName.split(" ")[0]}!
            </h1>
            <p className="max-w-2xl text-sm text-blue-100">
              {data.course?.title ?? "Career Development Skills"} — You have completed{" "}
              <span className="font-semibold text-white">{data.completedModulesCount}</span> of{" "}
              <span className="font-semibold text-white">{data.totalModulesCount}</span> modules (
              {data.overallCompletionPercentage}% overall progress).
            </p>
          </div>

          {data.continueLearning && (
            <Button asChild variant="accent" size="lg" className="shrink-0">
              <Link
                href={`/courses/${data.continueLearning.courseId}/modules/${data.continueLearning.moduleId}/lessons/${data.continueLearning.lessonId}`}
              >
                <PlayCircle className="h-4 w-4" />
                Continue Learning
              </Link>
            </Button>
          )}
        </div>

        {/* Key Metric Cards */}
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <Card>
            <CardHeader className="pb-2">
              <CardDescription>Overall Completion</CardDescription>
              <CardTitle className="text-3xl font-bold text-primary">
                {data.overallCompletionPercentage}%
              </CardTitle>
            </CardHeader>
            <CardContent>
              <Progress value={data.overallCompletionPercentage} label="Course completion" />
              <p className="mt-2 text-xs text-muted-foreground">
                {data.completedLessonsCount} of {data.totalLessonsCount} lessons finished
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-2">
              <CardDescription>Completed Modules</CardDescription>
              <CardTitle className="flex items-center justify-between text-3xl font-bold">
                <span>
                  {data.completedModulesCount}/{data.totalModulesCount}
                </span>
                <CheckCircle2 className="h-6 w-6 text-accent" />
              </CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-xs text-muted-foreground">
                {data.unlockedAchievementsCount} of {data.totalAchievementsCount} personal milestones unlocked
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-2">
              <CardDescription>Pending Assignments</CardDescription>
              <CardTitle className="flex items-center justify-between text-3xl font-bold">
                <span>{data.pendingAssignmentsCount}</span>
                <FileSpreadsheet className="h-6 w-6 text-secondary" />
              </CardTitle>
            </CardHeader>
            <CardContent>
              <Link
                href="/assignments"
                className="inline-flex items-center gap-1 text-xs font-medium text-secondary hover:underline"
              >
                View assignments <ArrowRight className="h-3 w-3" />
              </Link>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-2">
              <CardDescription>Upcoming Assessments</CardDescription>
              <CardTitle className="flex items-center justify-between text-3xl font-bold">
                <span>{data.upcomingAssessmentsCount}</span>
                <ClipboardCheck className="h-6 w-6 text-amber-500" />
              </CardTitle>
            </CardHeader>
            <CardContent>
              <Link
                href="/assessments"
                className="inline-flex items-center gap-1 text-xs font-medium text-secondary hover:underline"
              >
                Open assessment center <ArrowRight className="h-3 w-3" />
              </Link>
            </CardContent>
          </Card>
        </div>

        {/* Main Grid: Weekly Activity Chart + Course Progress + Next Up */}
        <div className="grid gap-6 lg:grid-cols-3">
          <Card className="lg:col-span-2">
            <CardHeader className="flex flex-row items-center justify-between">
              <div>
                <CardTitle>Weekly Learning Activity</CardTitle>
                <CardDescription>
                  Recorded study minutes across Career Development Skills lessons over the past 7 days
                </CardDescription>
              </div>
              <Badge variant="outline" className="gap-1">
                <CalendarClock className="h-3.5 w-3.5" /> Last 7 Days
              </Badge>
            </CardHeader>
            <CardContent>
              <WeeklyActivityChart data={data.weeklyActivity} />
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Sparkles className="h-5 w-5 text-accent" />
                Course & Certificate Status
              </CardTitle>
              <CardDescription>{data.course?.title ?? "Career Development Skills"}</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              {data.continueLearning && (
                <div className="rounded-xl border bg-muted/40 p-4 space-y-2">
                  <p className="text-xs font-semibold uppercase tracking-wider text-secondary">
                    Up Next
                  </p>
                  <p className="text-sm font-semibold">{data.continueLearning.moduleTitle}</p>
                  <p className="text-xs text-muted-foreground">{data.continueLearning.lessonTitle}</p>
                  <Button asChild size="sm" className="w-full mt-1">
                    <Link
                      href={`/courses/${data.continueLearning.courseId}/modules/${data.continueLearning.moduleId}/lessons/${data.continueLearning.lessonId}`}
                    >
                      Resume Lesson
                    </Link>
                  </Button>
                </div>
              )}

              <div className="rounded-xl border p-4 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-sm font-medium flex items-center gap-1.5">
                    <Award className="h-4 w-4 text-accent" /> Completion Certificate
                  </span>
                  <Badge variant={data.certificate ? "success" : "outline"}>
                    {data.certificate ? "Issued" : `${data.course?.certificateMinCompletion ?? 80}% req.`}
                  </Badge>
                </div>
                <p className="text-xs text-muted-foreground">
                  {data.certificate
                    ? `Certificate ${data.certificate.certificateCode} is ready for download.`
                    : "Complete at least 80% of lessons and pass the Final Assessment to unlock your QR-verified certificate."}
                </p>
                <Button asChild variant="outline" size="sm" className="w-full">
                  <Link href="/certificates">View Certificates & Milestones</Link>
                </Button>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Bottom Grid: Recent Grades, Upcoming Tasks, Announcements */}
        <div className="grid gap-6 lg:grid-cols-3">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between">
              <div>
                <CardTitle className="text-base">Recent Grades</CardTitle>
                <CardDescription>Latest evaluated quizzes & tasks</CardDescription>
              </div>
              <Link href="/grades" className="text-xs font-medium text-secondary hover:underline">
                All grades
              </Link>
            </CardHeader>
            <CardContent className="space-y-3">
              {data.recentGrades.length === 0 ? (
                <p className="text-sm text-muted-foreground">
                  No graded assessments yet. Complete a module check to view your marks here.
                </p>
              ) : (
                data.recentGrades.map((g) => (
                  <div key={g.id} className="flex items-center justify-between rounded-xl border p-3">
                    <div className="min-w-0 pr-2">
                      <p className="truncate text-sm font-medium">{g.title}</p>
                      <p className="text-xs text-muted-foreground capitalize">
                        {g.sourceType} • {formatDate(g.gradedAt)}
                      </p>
                    </div>
                    <Badge variant={g.percentage >= 60 ? "success" : "warning"}>
                      {g.score}/{g.maxScore} ({g.percentage}%)
                    </Badge>
                  </div>
                ))
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between">
              <div>
                <CardTitle className="text-base">Upcoming Assessments & Tasks</CardTitle>
                <CardDescription>Active quizzes & practical work</CardDescription>
              </div>
              <Link href="/curriculum" className="text-xs font-medium text-secondary hover:underline">
                Curriculum
              </Link>
            </CardHeader>
            <CardContent className="space-y-3">
              {data.upcomingAssessments.slice(0, 2).map((a) => (
                <Link
                  key={a.id}
                  href={`/assessments/${a.id}`}
                  className="flex items-center justify-between rounded-xl border p-3 hover:bg-muted/50 transition-colors"
                >
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium">{a.title}</p>
                    <p className="text-xs text-muted-foreground">
                      Quiz • {a.durationMinutes} mins • {a.totalMarks} marks
                    </p>
                  </div>
                  <Badge variant="secondary">Start</Badge>
                </Link>
              ))}
              {data.pendingAssignments.slice(0, 2).map((asg) => (
                <Link
                  key={asg.id}
                  href={`/assignments/${asg.id}`}
                  className="flex items-center justify-between rounded-xl border p-3 hover:bg-muted/50 transition-colors"
                >
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium">{asg.title}</p>
                    <p className="text-xs text-muted-foreground">
                      Assignment • Due {formatDate(asg.dueDate)}
                    </p>
                  </div>
                  <Badge variant="outline">Submit</Badge>
                </Link>
              ))}
              {data.upcomingAssessments.length === 0 && data.pendingAssignments.length === 0 && (
                <p className="text-sm text-muted-foreground">
                  You are completely caught up on all published assessments and assignments!
                </p>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between">
              <div>
                <CardTitle className="flex items-center gap-1.5 text-base">
                  <Megaphone className="h-4 w-4 text-secondary" />
                  Recent Announcements
                </CardTitle>
                <CardDescription>School & educator notices</CardDescription>
              </div>
              <Link href="/announcements" className="text-xs font-medium text-secondary hover:underline">
                View all
              </Link>
            </CardHeader>
            <CardContent className="space-y-3">
              {data.recentAnnouncements.map((ann) => (
                <div key={ann.id} className="rounded-xl border p-3 space-y-1">
                  <div className="flex items-center justify-between gap-2">
                    <p className="truncate text-sm font-semibold">{ann.title}</p>
                    {ann.isPinned && <Badge variant="secondary">Pinned</Badge>}
                  </div>
                  <p className="line-clamp-2 text-xs text-muted-foreground">{ann.body}</p>
                  <p className="text-[11px] text-muted-foreground">{formatDate(ann.publishedAt)}</p>
                </div>
              ))}
            </CardContent>
          </Card>
        </div>

        {/* Quick Course Link */}
        <Card>
          <CardContent className="flex flex-col gap-4 p-6 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-center gap-3">
              <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-primary/10 text-primary">
                <BookOpen className="h-5 w-5" />
              </div>
              <div>
                <p className="font-semibold">Explore All 15 Career Development Skills Modules</p>
                <p className="text-xs text-muted-foreground">
                  View module objectives, age-tailored study notes, practice questions, and quizzes.
                </p>
              </div>
            </div>
            <Button asChild variant="outline">
              <Link href="/curriculum">Open Full Curriculum</Link>
            </Button>
          </CardContent>
        </Card>
      </div>
    </LmsShell>
  );
}
