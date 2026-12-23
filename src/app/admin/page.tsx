import Link from "next/link";
import { redirect } from "next/navigation";
import {
  Award,
  BookOpen,
  Download,
  Megaphone,
  ShieldCheck,
  Users,
} from "lucide-react";
import { BandDistributionChart } from "@/components/charts/band-distribution-chart";
import { LmsShell } from "@/components/layout/lms-shell";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { getAuthContext } from "@/lib/auth/session";
import { getAdminDashboardData } from "@/lib/db/lms-service";
import { formatDate } from "@/lib/utils";

export const dynamic = "force-dynamic";

export default async function AdminDashboardPage() {
  const ctx = await getAuthContext();
  if (!ctx) redirect("/login");
  if (ctx.user.role !== "admin") redirect("/dashboard");

  const data = await getAdminDashboardData(ctx.user);

  return (
    <LmsShell user={ctx.user} schoolName={ctx.schoolName}>
      <div className="mx-auto max-w-7xl space-y-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="text-2xl font-bold sm:text-3xl">School Administration Console</h1>
            <p className="text-sm text-muted-foreground">
              {data.school?.name} ({data.school?.code}) — Platform governance, accounts, curriculum & analytics.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button asChild variant="outline">
              <a href="/api/teacher/reports/export">
                <Download className="h-4 w-4" /> Export Report
              </a>
            </Button>
            <Button asChild>
              <Link href="/admin/users">Manage Users</Link>
            </Button>
          </div>
        </div>

        {/* Metrics */}
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <Card>
            <CardHeader className="pb-2">
              <CardDescription>Enrolled Students</CardDescription>
              <CardTitle className="flex items-center justify-between text-3xl">
                {data.counts.students}
                <Users className="h-6 w-6 text-secondary" />
              </CardTitle>
            </CardHeader>
            <CardContent className="text-xs text-muted-foreground">
              {data.counts.classes} classes • {data.counts.sections} sections
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-2">
              <CardDescription>Educators</CardDescription>
              <CardTitle className="flex items-center justify-between text-3xl">
                {data.counts.teachers}
                <ShieldCheck className="h-6 w-6 text-primary" />
              </CardTitle>
            </CardHeader>
            <CardContent className="text-xs text-muted-foreground">
              Assigned across Classes 6–12
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-2">
              <CardDescription>CDS Modules</CardDescription>
              <CardTitle className="flex items-center justify-between text-3xl">
                {data.counts.modules}
                <BookOpen className="h-6 w-6 text-accent" />
              </CardTitle>
            </CardHeader>
            <CardContent>
              <Link href="/admin/courses" className="text-xs font-medium text-secondary hover:underline">
                Edit curriculum modules →
              </Link>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-2">
              <CardDescription>Issued Certificates</CardDescription>
              <CardTitle className="flex items-center justify-between text-3xl">
                {data.counts.certificates}
                <Award className="h-6 w-6 text-amber-500" />
              </CardTitle>
            </CardHeader>
            <CardContent>
              <Link href="/certificates" className="text-xs font-medium text-secondary hover:underline">
                View issued credentials →
              </Link>
            </CardContent>
          </Card>
        </div>

        <div className="grid gap-6 lg:grid-cols-3">
          <Card className="lg:col-span-2">
            <CardHeader>
              <CardTitle>Grade-Band Enrollment & Completion Analytics</CardTitle>
              <CardDescription>
                Real-time completion averages across Classes 6–8, 9–10, and 11–12
              </CardDescription>
            </CardHeader>
            <CardContent>
              <BandDistributionChart data={data.bandDistribution} />
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Quick Admin Actions</CardTitle>
              <CardDescription>Common school management workflows</CardDescription>
            </CardHeader>
            <CardContent className="space-y-2.5">
              <Button asChild variant="outline" className="w-full justify-start">
                <Link href="/admin/users">
                  <Users className="h-4 w-4 text-secondary" /> Provision Students / CSV Import
                </Link>
              </Button>
              <Button asChild variant="outline" className="w-full justify-start">
                <Link href="/admin/courses">
                  <BookOpen className="h-4 w-4 text-accent" /> Edit 15-Module Curriculum
                </Link>
              </Button>
              <Button asChild variant="outline" className="w-full justify-start">
                <Link href="/announcements">
                  <Megaphone className="h-4 w-4 text-primary" /> Manage School Announcements
                </Link>
              </Button>
              <Button asChild variant="outline" className="w-full justify-start">
                <Link href="/settings">
                  <ShieldCheck className="h-4 w-4 text-amber-500" /> Privacy & Retention Policy
                </Link>
              </Button>
            </CardContent>
          </Card>
        </div>

        {/* Audit Logs */}
        <Card>
          <CardHeader>
            <CardTitle>Security & Governance Audit Log</CardTitle>
            <CardDescription>Recent school-isolated administrative and authentication events</CardDescription>
          </CardHeader>
          <CardContent className="space-y-2">
            {data.auditLogs.slice(0, 8).map((log) => (
              <div
                key={log.id}
                className="flex flex-wrap items-center justify-between gap-2 rounded-xl border px-3.5 py-2.5 text-xs"
              >
                <div className="flex items-center gap-2">
                  <Badge variant="outline">{log.action}</Badge>
                  <span className="text-muted-foreground">
                    {log.entityType} {log.entityId ? `(${log.entityId.slice(0, 10)})` : ""}
                  </span>
                </div>
                <span className="text-muted-foreground">{formatDate(log.createdAt)}</span>
              </div>
            ))}
          </CardContent>
        </Card>
      </div>
    </LmsShell>
  );
}
