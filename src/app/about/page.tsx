import Link from "next/link";
import { Award, BookOpenCheck, LockKeyhole, School, Users } from "lucide-react";
import { PublicFooter, PublicNavbar } from "@/components/layout/public-navbar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export default function AboutPage() {
  return (
    <div className="flex min-h-screen flex-col">
      <PublicNavbar />
      <main className="mx-auto w-full max-w-5xl flex-1 px-4 py-12 sm:px-6 lg:px-8 space-y-10">
        <div className="space-y-4">
          <Badge variant="secondary">About SkillBridge LMS</Badge>
          <h1 className="text-3xl font-bold sm:text-4xl">
            Empowering Class 6–12 Students with Career Development Skills
          </h1>
          <p className="text-base leading-relaxed text-muted-foreground">
            SkillBridge LMS is an original, school-first Learning Management System built exclusively
            around Career Development Skills (CDS). Rather than treating communication, reasoning,
            ethical AI awareness, and career planning as afterthoughts, SkillBridge gives every
            school a structured 15-module progression tailored for middle and senior learners.
          </p>
        </div>

        <div className="grid gap-6 md:grid-cols-2">
          {[
            {
              icon: BookOpenCheck,
              title: "Age-Differentiated Pedagogy",
              body: "Each lesson carries tailored explanations, examples, and practical activities for Classes 6–8, 9–10, and 11–12—editable directly by school administrators.",
            },
            {
              icon: LockKeyhole,
              title: "Server-Validated Assessments",
              body: "Timed exams, randomized question banks, automatic answer saving, objective auto-grading, teacher descriptive evaluation, and extra-time accommodations.",
            },
            {
              icon: Award,
              title: "Positive Milestones & QR Certificates",
              body: "Students earn encouraging milestone badges and verifiable PDF certificates with QR codes—without toxic rankings or public scoreboards.",
            },
            {
              icon: School,
              title: "Multi-School Data Isolation",
              body: "Built on PostgreSQL Row Level Security (RLS), school-managed account provisioning, guardian consent tracking, and full audit logging.",
            },
          ].map((item) => {
            const Icon = item.icon;
            return (
              <Card key={item.title}>
                <CardHeader>
                  <Icon className="h-6 w-6 text-secondary" />
                  <CardTitle className="pt-2">{item.title}</CardTitle>
                </CardHeader>
                <CardContent className="text-sm leading-relaxed text-muted-foreground">
                  {item.body}
                </CardContent>
              </Card>
            );
          })}
        </div>

        <Card className="bg-primary text-primary-foreground">
          <CardContent className="flex flex-col gap-4 p-8 sm:flex-row sm:items-center sm:justify-between">
            <div className="space-y-1">
              <div className="flex items-center gap-2 text-xs uppercase tracking-wider opacity-85">
                <Users className="h-4 w-4" /> Ready to explore?
              </div>
              <h2 className="text-xl font-bold">Sign in with your school or demo credentials</h2>
            </div>
            <Button asChild variant="accent" size="lg">
              <Link href="/login">Go to Login</Link>
            </Button>
          </CardContent>
        </Card>
      </main>
      <PublicFooter />
    </div>
  );
}
