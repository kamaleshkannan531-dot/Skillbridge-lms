import Link from "next/link";
import { redirect } from "next/navigation";
import { Award, CheckCircle2, Download, ExternalLink, Lock, QrCode } from "lucide-react";
import { LmsShell } from "@/components/layout/lms-shell";
import { AdminCertificatesClient } from "@/components/lms/admin-certificates-client";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { getAuthContext } from "@/lib/auth/session";
import { getStudentDashboardData } from "@/lib/db/lms-service";
import { loadSchoolSnapshot } from "@/lib/db/repository";
import { formatDate } from "@/lib/utils";

export const dynamic = "force-dynamic";

export default async function CertificatesPage() {
  const ctx = await getAuthContext();
  if (!ctx) redirect("/login");

  const db = await loadSchoolSnapshot(ctx.user.schoolId);
  const summary = await getStudentDashboardData(ctx.user);

  const visibleCerts =
    ctx.user.role === "student"
      ? db.certificates.filter((c) => c.studentId === ctx.user.id && !c.revokedAt)
      : db.certificates.filter((c) => c.schoolId === ctx.user.schoolId && !c.revokedAt);

  const allSchoolCerts = db.certificates.filter((c) => c.schoolId === ctx.user.schoolId);
  const schoolStudents = db.profiles.filter(
    (p) => p.schoolId === ctx.user.schoolId && p.role === "student"
  );

  return (
    <LmsShell user={ctx.user} schoolName={ctx.schoolName}>
      <div className="mx-auto max-w-5xl space-y-6">
        <div>
          <h1 className="text-2xl font-bold sm:text-3xl">Completion Certificates</h1>
          <p className="text-sm text-muted-foreground">
            Download official PDF certificates with QR-code authenticity verification.
          </p>
        </div>

        {ctx.user.role === "admin" && (
          <AdminCertificatesClient students={schoolStudents} certificates={allSchoolCerts} />
        )}

        {ctx.user.role === "student" && visibleCerts.length === 0 && (
          <Card className="border-dashed">
            <CardHeader>
              <div className="flex items-center gap-2 text-muted-foreground">
                <Lock className="h-5 w-5" />
                <CardTitle className="text-lg">Certificate Locked — Keep Going!</CardTitle>
              </div>
              <CardDescription>
                Complete at least {summary.course?.certificateMinCompletion ?? 80}% of course lessons
                and pass the Final Assessment to unlock your downloadable certificate.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-1.5">
                <div className="flex justify-between text-xs font-medium">
                  <span>Current Course Progress</span>
                  <span>{summary.overallCompletionPercentage}%</span>
                </div>
                <Progress value={summary.overallCompletionPercentage} />
              </div>
              <div className="flex flex-wrap gap-3">
                <Button asChild>
                  <Link href="/curriculum">Continue Modules</Link>
                </Button>
                <Button asChild variant="outline">
                  <Link href="/assessments">Open Assessments</Link>
                </Button>
              </div>
            </CardContent>
          </Card>
        )}

        <div className="grid gap-6 md:grid-cols-2">
          {visibleCerts.map((cert) => (
            <Card key={cert.id} className="border-t-4 border-t-accent">
              <CardHeader className="space-y-2">
                <div className="flex items-center justify-between">
                  <Badge variant="success" className="gap-1">
                    <CheckCircle2 className="h-3.5 w-3.5" /> Verified Credential
                  </Badge>
                  <span className="font-mono text-xs text-muted-foreground">
                    {cert.certificateCode}
                  </span>
                </div>
                <CardTitle className="flex items-center gap-2 text-xl">
                  <Award className="h-5 w-5 text-accent" />
                  {cert.courseTitleSnapshot}
                </CardTitle>
                <CardDescription>
                  Awarded to <strong>{cert.studentNameSnapshot}</strong> • {cert.schoolNameSnapshot}
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="rounded-xl bg-muted/50 p-3 text-xs text-muted-foreground space-y-1">
                  <p>Completion Date: {formatDate(cert.issuedAt)}</p>
                  <p>Completion Score: {cert.completionPercentage}%</p>
                </div>
                <div className="flex flex-wrap gap-2">
                  <Button asChild size="sm">
                    <a href={`/api/certificates/${cert.certificateCode}/pdf`}>
                      <Download className="h-4 w-4" /> Download PDF
                    </a>
                  </Button>
                  <Button asChild variant="outline" size="sm">
                    <Link href={`/verify/${cert.certificateCode}`}>
                      <QrCode className="h-4 w-4" /> Verify Page <ExternalLink className="h-3 w-3" />
                    </Link>
                  </Button>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      </div>
    </LmsShell>
  );
}
