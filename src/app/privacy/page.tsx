import { ShieldCheck } from "lucide-react";
import { PublicFooter, PublicNavbar } from "@/components/layout/public-navbar";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export default function PrivacyPolicyPage() {
  return (
    <div className="flex min-h-screen flex-col">
      <PublicNavbar />
      <main className="mx-auto w-full max-w-4xl flex-1 px-4 py-12 sm:px-6 space-y-6">
        <div className="flex items-center gap-2 text-accent">
          <ShieldCheck className="h-6 w-6" />
          <span className="text-sm font-semibold uppercase tracking-wider">Student Privacy Notice</span>
        </div>
        <h1 className="text-3xl font-bold">SkillBridge LMS Privacy & Data Protection Policy</h1>
        <p className="text-sm text-muted-foreground">
          Designed to support responsible school governance and Indian student data protection
          principles (including Digital Personal Data Protection guidelines), subject to institutional
          legal review prior to live school rollout.
        </p>

        {[
          {
            title: "1. Data Minimization & School-Managed Accounts",
            body: "SkillBridge LMS collects only the minimum academic information required for Career Development Skills instruction: student name, school-issued email, admission ID, class/section, and learning/assessment records. Public student profiles, advertising, and behavioral tracking are strictly disabled.",
          },
          {
            title: "2. Parent / Guardian Consent & Age Safeguards",
            body: "Schools can enforce verifiable parent or guardian consent before activating accounts for students under 18. Guardian contact records are stored in masked form inside the school's isolated tenant.",
          },
          {
            title: "3. Multi-School Row Level Security",
            body: "Every school's data is strictly isolated at the database layer via PostgreSQL Row Level Security (RLS). Students can view only their own progress, grades, and certificates; teachers view only their assigned classes and school.",
          },
          {
            title: "4. Retention, Export & Deletion Rights",
            body: "School administrators configure retention schedules (default 1095 days). Students and guardians may initiate data deletion or export requests through Settings or via the school administrator, logged in immutable audit trails.",
          },
        ].map((sec) => (
          <Card key={sec.title}>
            <CardHeader>
              <CardTitle className="text-lg">{sec.title}</CardTitle>
            </CardHeader>
            <CardContent className="text-sm leading-relaxed text-muted-foreground">
              {sec.body}
            </CardContent>
          </Card>
        ))}
      </main>
      <PublicFooter />
    </div>
  );
}
