import Link from "next/link";
import { redirect } from "next/navigation";
import { ShieldCheck, User } from "lucide-react";
import { LmsShell } from "@/components/layout/lms-shell";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { getAuthContext } from "@/lib/auth/session";
import { loadSchoolSnapshot } from "@/lib/db/repository";

export const dynamic = "force-dynamic";

export default async function ProfilePage() {
  const ctx = await getAuthContext();
  if (!ctx) redirect("/login");

  const db = await loadSchoolSnapshot(ctx.user.schoolId);
  const cls = ctx.user.classId ? db.classes.find((c) => c.id === ctx.user.classId) : null;
  const sec = ctx.user.sectionId ? db.sections.find((s) => s.id === ctx.user.sectionId) : null;

  return (
    <LmsShell user={ctx.user} schoolName={ctx.schoolName}>
      <div className="mx-auto max-w-4xl space-y-6">
        <div>
          <h1 className="text-2xl font-bold sm:text-3xl">My Profile</h1>
          <p className="text-sm text-muted-foreground">
            Private school-managed academic identity (never shared publicly).
          </p>
        </div>

        <Card>
          <CardHeader className="flex flex-row items-center gap-4 border-b">
            <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-primary text-lg font-bold text-primary-foreground">
              {ctx.user.fullName
                .split(" ")
                .map((n) => n[0])
                .join("")
                .slice(0, 2)
                .toUpperCase()}
            </div>
            <div>
              <CardTitle className="flex items-center gap-2">
                {ctx.user.fullName}
                <Badge variant="secondary" className="capitalize">
                  {ctx.user.role}
                </Badge>
              </CardTitle>
              <CardDescription>{ctx.schoolName}</CardDescription>
            </div>
          </CardHeader>
          <CardContent className="grid gap-4 pt-6 sm:grid-cols-2 text-sm">
            <div className="rounded-xl border p-3.5">
              <p className="text-xs text-muted-foreground">School Email</p>
              <p className="font-medium mt-0.5">{ctx.user.email}</p>
            </div>
            <div className="rounded-xl border p-3.5">
              <p className="text-xs text-muted-foreground">Admission / Staff ID</p>
              <p className="font-medium mt-0.5">{ctx.user.admissionOrStaffId}</p>
            </div>
            {cls && (
              <div className="rounded-xl border p-3.5">
                <p className="text-xs text-muted-foreground">Class & Section</p>
                <p className="font-medium mt-0.5">
                  {cls.name} {sec ? `• ${sec.name}` : ""} (Classes {cls.gradeBand})
                </p>
              </div>
            )}
            <div className="rounded-xl border p-3.5">
              <p className="text-xs text-muted-foreground">Guardian Consent Status</p>
              <p className="font-medium mt-0.5 capitalize">
                {ctx.user.guardianConsentStatus.replace("_", " ")}
              </p>
            </div>
            <div className="rounded-xl border p-3.5">
              <p className="text-xs text-muted-foreground">Assessment Time Accommodation</p>
              <p className="font-medium mt-0.5">
                {ctx.user.accommodationExtraMinutes > 0
                  ? `+${ctx.user.accommodationExtraMinutes} extra minutes`
                  : "Standard timing"}
              </p>
            </div>
            <div className="rounded-xl border p-3.5 flex items-center justify-between">
              <div>
                <p className="text-xs text-muted-foreground">Privacy & Preferences</p>
                <p className="font-medium mt-0.5 flex items-center gap-1">
                  <ShieldCheck className="h-4 w-4 text-accent" /> School-Isolated
                </p>
              </div>
              <Button asChild variant="outline" size="sm">
                <Link href="/settings">
                  <User className="h-3.5 w-3.5" /> Settings
                </Link>
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    </LmsShell>
  );
}
