import Link from "next/link";
import { Award, CheckCircle2, ShieldAlert } from "lucide-react";
import { PublicFooter, PublicNavbar } from "@/components/layout/public-navbar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { readLocalDb } from "@/lib/db/demo-store";
import { formatDate } from "@/lib/utils";

export const dynamic = "force-dynamic";

/**
 * Minimal-disclosure certificate verification page.
 * Exposes ONLY certificate ID, recipient display name, school name, course title, and issue date.
 * Never exposes student email, admission ID, grades, or personal metadata.
 */
export default async function CertificateVerificationPage({
  params,
}: {
  params: Promise<{ certificateId: string }>;
}) {
  const { certificateId } = await params;
  const db = readLocalDb();
  const cert = db.certificates.find(
    (c) => c.certificateCode === certificateId || c.id === certificateId
  );

  const isValid = Boolean(cert && !cert.revokedAt);

  return (
    <div className="flex min-h-screen flex-col">
      <PublicNavbar />
      <main className="flex flex-1 items-center justify-center px-4 py-14">
        <Card className="w-full max-w-lg shadow-lg">
          <CardHeader className="text-center space-y-2">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-primary/10">
              {isValid ? (
                <Award className="h-7 w-7 text-accent" />
              ) : (
                <ShieldAlert className="h-7 w-7 text-red-500" />
              )}
            </div>
            <Badge variant={isValid ? "success" : "destructive"} className="mx-auto w-fit">
              {isValid ? "Authentic SkillBridge Certificate" : "Certificate Not Found or Revoked"}
            </Badge>
            <CardTitle className="text-2xl">Credential Verification</CardTitle>
            <CardDescription>Certificate Code: {certificateId}</CardDescription>
          </CardHeader>

          <CardContent className="space-y-4">
            {isValid && cert ? (
              <div className="rounded-xl border bg-muted/40 p-5 space-y-3 text-sm">
                <div className="flex items-center gap-2 font-semibold text-emerald-700 dark:text-emerald-300">
                  <CheckCircle2 className="h-4 w-4" />
                  Verified Active Completion Record
                </div>
                <div className="grid gap-2 pt-2 border-t text-xs sm:text-sm">
                  <div className="flex justify-between gap-4">
                    <span className="text-muted-foreground">Recipient</span>
                    <span className="font-semibold text-right">{cert.studentNameSnapshot}</span>
                  </div>
                  <div className="flex justify-between gap-4">
                    <span className="text-muted-foreground">School</span>
                    <span className="font-medium text-right">{cert.schoolNameSnapshot}</span>
                  </div>
                  <div className="flex justify-between gap-4">
                    <span className="text-muted-foreground">Program</span>
                    <span className="font-medium text-right">{cert.courseTitleSnapshot}</span>
                  </div>
                  <div className="flex justify-between gap-4">
                    <span className="text-muted-foreground">Issue Date</span>
                    <span className="font-medium text-right">{formatDate(cert.issuedAt)}</span>
                  </div>
                </div>
              </div>
            ) : (
              <p className="text-center text-sm text-muted-foreground">
                No active SkillBridge LMS certificate matched this verification identifier.
              </p>
            )}

            <p className="text-center text-[11px] text-muted-foreground">
              Privacy protection: Only minimum verification details are displayed on public links.
            </p>
            <Button asChild variant="outline" className="w-full">
              <Link href="/">Return to SkillBridge LMS</Link>
            </Button>
          </CardContent>
        </Card>
      </main>
      <PublicFooter />
    </div>
  );
}
