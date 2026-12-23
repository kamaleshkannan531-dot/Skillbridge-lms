import { redirect } from "next/navigation";
import { Award, CheckCircle2, Compass, Sparkles, TrendingUp } from "lucide-react";
import { WeeklyActivityChart } from "@/components/charts/weekly-activity-chart";
import { LmsShell } from "@/components/layout/lms-shell";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { getAuthContext } from "@/lib/auth/session";
import { getStudentDashboardData } from "@/lib/db/lms-service";
import { loadSchoolSnapshot } from "@/lib/db/repository";

export const dynamic = "force-dynamic";

export default async function ProgressReportPage() {
  const ctx = await getAuthContext();
  if (!ctx) redirect("/login");

  const db = await loadSchoolSnapshot(ctx.user.schoolId);
  const summary = await getStudentDashboardData(ctx.user);
  const modules = db.modules
    .filter((m) => m.schoolId === ctx.user.schoolId && m.isPublished)
    .sort((a, b) => a.orderIndex - b.orderIndex);

  const completedSet = new Set(
    db.lessonProgress
      .filter((lp) => lp.studentId === ctx.user.id && lp.isCompleted)
      .map((lp) => lp.lessonId)
  );

  const unlockedAchIds = new Set(
    db.studentAchievements
      .filter((sa) => sa.studentId === ctx.user.id)
      .map((sa) => sa.achievementId)
  );
  const achievements = db.achievements.filter(
    (a) => !a.schoolId || a.schoolId === ctx.user.schoolId
  );

  return (
    <LmsShell user={ctx.user} schoolName={ctx.schoolName}>
      <div className="mx-auto max-w-6xl space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold sm:text-3xl">Personal Progress Report</h1>
            <p className="text-sm text-muted-foreground">
              Track your module mastery, study consistency, and personal milestones without comparison pressure.
            </p>
          </div>
          <Badge variant="success" className="gap-1.5 px-3 py-1.5 text-sm">
            <TrendingUp className="h-4 w-4" /> {summary.overallCompletionPercentage}% Complete
          </Badge>
        </div>

        <div className="grid gap-6 lg:grid-cols-2">
          <Card>
            <CardHeader>
              <CardTitle>Weekly Study Consistency</CardTitle>
              <CardDescription>Minutes invested across the last 7 days</CardDescription>
            </CardHeader>
            <CardContent>
              <WeeklyActivityChart data={summary.weeklyActivity} />
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Sparkles className="h-5 w-5 text-accent" />
                Personal Learning Milestones
              </CardTitle>
              <CardDescription>
                Positive badges earned by completing modules and assessments at your own pace
              </CardDescription>
            </CardHeader>
            <CardContent className="grid gap-3 sm:grid-cols-2">
              {achievements.map((ach) => {
                const unlocked = unlockedAchIds.has(ach.id);
                return (
                  <div
                    key={ach.id}
                    className={`rounded-xl border p-3.5 transition-colors ${
                      unlocked ? "border-emerald-500/40 bg-emerald-500/10" : "opacity-60"
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      {unlocked ? (
                        <Award className="h-5 w-5 text-accent" />
                      ) : (
                        <Compass className="h-5 w-5 text-muted-foreground" />
                      )}
                      <Badge variant={unlocked ? "success" : "outline"}>
                        {unlocked ? "Earned" : "Milestone"}
                      </Badge>
                    </div>
                    <p className="mt-2 text-sm font-semibold">{ach.title}</p>
                    <p className="mt-0.5 text-xs text-muted-foreground">{ach.description}</p>
                  </div>
                );
              })}
            </CardContent>
          </Card>
        </div>

        <Card>
          <CardHeader>
            <CardTitle>15-Module Mastery Breakdown</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {modules.map((mod) => {
              const modLessons = db.lessons.filter((l) => l.moduleId === mod.id && l.isPublished);
              const done = modLessons.filter((l) => completedSet.has(l.id)).length;
              const pct = modLessons.length > 0 ? Math.round((done / modLessons.length) * 100) : 0;
              return (
                <div key={mod.id} className="space-y-1.5 rounded-xl border p-3">
                  <div className="flex items-center justify-between text-sm">
                    <span className="font-medium flex items-center gap-2">
                      {pct === 100 && <CheckCircle2 className="h-4 w-4 text-accent" />}
                      Module {mod.orderIndex}: {mod.title}
                    </span>
                    <span className="text-xs font-semibold">{pct}%</span>
                  </div>
                  <Progress value={pct} />
                </div>
              );
            })}
          </CardContent>
        </Card>
      </div>
    </LmsShell>
  );
}
