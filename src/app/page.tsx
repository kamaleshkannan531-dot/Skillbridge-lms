import Link from "next/link";
import {
  ArrowRight,
  Award,
  BookOpen,
  CheckCircle2,
  Compass,
  Lock,
  MessageSquare,
  ShieldCheck,
  Sparkles,
  Users,
} from "lucide-react";
import { PublicFooter, PublicNavbar } from "@/components/layout/public-navbar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { CDS_MODULES_BLUEPRINT } from "@/lib/curriculum/seed-modules";

export default function LandingPage() {
  return (
    <div className="flex min-h-screen flex-col">
      <PublicNavbar />

      <main className="flex-1">
        {/* Hero Section */}
        <section className="relative overflow-hidden border-b bg-gradient-to-b from-primary/5 via-background to-background">
          <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6 sm:py-24 lg:px-8">
            <div className="grid items-center gap-12 lg:grid-cols-2">
              <div className="space-y-6 animate-fade-up">
                <Badge variant="secondary" className="px-3 py-1 text-xs">
                  Exclusively Built for Class 6 to Class 12 Career Development Skills
                </Badge>
                <h1 className="text-4xl font-bold tracking-tight text-foreground sm:text-5xl lg:text-[3.25rem] lg:leading-[1.12]">
                  Building Skills.{" "}
                  <span className="bg-gradient-to-r from-brand-navy via-brand-blue to-brand-emerald bg-clip-text text-transparent">
                    Shaping Futures.
                  </span>
                </h1>
                <p className="max-w-xl text-base leading-relaxed text-muted-foreground sm:text-lg">
                  SkillBridge LMS empowers schools with a structured 15-module Career Development
                  Skills (CDS) curriculum—teaching confident communication, critical reasoning,
                  ethical AI literacy, leadership, and interview readiness in a privacy-first student portal.
                </p>
                <div className="flex flex-wrap items-center gap-3">
                  <Button asChild size="lg">
                    <Link href="/login">
                      Sign In to Portal <ArrowRight className="h-4 w-4" />
                    </Link>
                  </Button>
                  <Button asChild variant="outline" size="lg">
                    <Link href="/about">Explore Curriculum & Architecture</Link>
                  </Button>
                </div>

                <div className="grid grid-cols-3 gap-4 pt-4 border-t max-w-lg">
                  <div>
                    <p className="text-2xl font-bold text-primary">15</p>
                    <p className="text-xs text-muted-foreground">Structured CDS Modules</p>
                  </div>
                  <div>
                    <p className="text-2xl font-bold text-secondary">6–12</p>
                    <p className="text-xs text-muted-foreground">Age-Adapted Grade Bands</p>
                  </div>
                  <div>
                    <p className="text-2xl font-bold text-accent">QR</p>
                    <p className="text-xs text-muted-foreground">Verifiable Certificates</p>
                  </div>
                </div>
              </div>

              {/* Academic Preview Card */}
              <div className="rounded-3xl border bg-card p-6 shadow-xl">
                <div className="flex items-center justify-between border-b pb-4">
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-wider text-secondary">
                      Flagship Program
                    </p>
                    <h2 className="text-xl font-bold">Career Development Skills (CDS-101)</h2>
                  </div>
                  <Badge variant="success">School Ready</Badge>
                </div>
                <div className="mt-5 grid gap-3 sm:grid-cols-2">
                  {[
                    {
                      icon: MessageSquare,
                      title: "Communication & Debate",
                      desc: "Self-introduction, active listening, public speaking, GD & debate skills.",
                    },
                    {
                      icon: Compass,
                      title: "Reasoning & AI Literacy",
                      desc: "Picture perception, cognitive thinking, logical aptitude & ethical AI use.",
                    },
                    {
                      icon: Users,
                      title: "Leadership & Time Mastery",
                      desc: "Servant leadership, conflict resolution, and Eisenhower prioritization.",
                    },
                    {
                      icon: Award,
                      title: "Career & Interview Prep",
                      desc: "SMART goal roadmaps, slide storytelling, STAR interviews & Final Assessment.",
                    },
                  ].map((item) => {
                    const Icon = item.icon;
                    return (
                      <div key={item.title} className="rounded-xl border bg-background/70 p-4">
                        <Icon className="h-5 w-5 text-secondary" />
                        <h3 className="mt-2 text-sm font-semibold">{item.title}</h3>
                        <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
                          {item.desc}
                        </p>
                      </div>
                    );
                  })}
                </div>
                <div className="mt-5 flex items-center justify-between rounded-xl bg-muted/60 px-4 py-3 text-xs">
                  <span className="flex items-center gap-2 font-medium text-foreground">
                    <ShieldCheck className="h-4 w-4 text-accent" />
                    No ads, no public rankings, strict school-level data isolation
                  </span>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Differentiated Grade Bands */}
        <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
          <div className="mx-auto max-w-2xl text-center">
            <h2 className="text-3xl font-bold">Age-Appropriate Learning Across Classes 6–12</h2>
            <p className="mt-3 text-sm text-muted-foreground sm:text-base">
              Every module adapts examples, activities, and study notes to match each student&apos;s
              developmental stage—managed dynamically by school administrators.
            </p>
          </div>
          <div className="mt-10 grid gap-6 md:grid-cols-3">
            {[
              {
                band: "Classes 6–8",
                subtitle: "Foundation Explorers",
                points: [
                  "Guided storytelling & confidence building",
                  "Friendly peer-listening & teamwork games",
                  "Digital safety habits & curiosity-driven discovery",
                ],
              },
              {
                band: "Classes 9–10",
                subtitle: "Skill Builders",
                points: [
                  "Structured frameworks: PPF, 7 Cs, PREP & CEI",
                  "Eisenhower prioritization & aptitude fluency",
                  "Practical group discussions & AI fact-checking",
                ],
              },
              {
                band: "Classes 11–12",
                subtitle: "Career & College Ready",
                points: [
                  "Executive pitches & STAR interview portfolios",
                  "First-principles reasoning & impact calculus",
                  "Career roadmaps, capstone decks & verified credentials",
                ],
              },
            ].map((tier) => (
              <Card key={tier.band} className="border-t-4 border-t-secondary">
                <CardHeader>
                  <Badge variant="outline" className="w-fit">{tier.band}</Badge>
                  <CardTitle className="pt-2">{tier.subtitle}</CardTitle>
                </CardHeader>
                <CardContent className="space-y-2.5 text-sm text-muted-foreground">
                  {tier.points.map((pt) => (
                    <div key={pt} className="flex items-start gap-2">
                      <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-accent" />
                      <span>{pt}</span>
                    </div>
                  ))}
                </CardContent>
              </Card>
            ))}
          </div>
        </section>

        {/* 15-Module Curriculum Overview */}
        <section className="border-y bg-muted/40 py-16">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
              <div>
                <h2 className="text-3xl font-bold">Complete 15-Module CDS Curriculum</h2>
                <p className="mt-2 text-sm text-muted-foreground">
                  Each module combines objectives, lessons, real-life examples, study notes, quizzes, and assignments.
                </p>
              </div>
              <Button asChild variant="outline">
                <Link href="/login">Start Learning</Link>
              </Button>
            </div>
            <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {CDS_MODULES_BLUEPRINT.map((mod) => (
                <Card key={mod.orderIndex} className="hover:shadow-md transition-shadow">
                  <CardHeader className="pb-3">
                    <div className="flex items-center justify-between">
                      <Badge variant="default">Module {mod.orderIndex}</Badge>
                      <span className="text-xs text-muted-foreground">{mod.estimatedMinutes} mins</span>
                    </div>
                    <CardTitle className="pt-2 text-base">{mod.title}</CardTitle>
                    <CardDescription className="text-xs leading-relaxed">
                      {mod.summary}
                    </CardDescription>
                  </CardHeader>
                </Card>
              ))}
            </div>
          </div>
        </section>

        {/* Three Dedicated Role Portals & Student Safety */}
        <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
          <div className="grid gap-8 lg:grid-cols-2">
            <Card>
              <CardHeader>
                <div className="flex items-center gap-2 text-secondary">
                  <BookOpen className="h-5 w-5" />
                  <span className="text-xs font-semibold uppercase tracking-wider">Three Role Portals</span>
                </div>
                <CardTitle>Purpose-Built for Students, Teachers & Administrators</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4 text-sm text-muted-foreground">
                <div>
                  <p className="font-semibold text-foreground">Student Workspace</p>
                  <p>Track module progress, auto-save timed quizzes, submit reflections, view feedback, and earn QR-verifiable certificates.</p>
                </div>
                <div>
                  <p className="font-semibold text-foreground">Teacher Evaluation Suite</p>
                  <p>Create lessons and quizzes, review descriptive answers, grade assignments with individual feedback, and export class CSV reports.</p>
                </div>
                <div>
                  <p className="font-semibold text-foreground">Administrator Console</p>
                  <p>Provision students via CSV import, configure accommodations, update curriculum modules without code edits, and monitor audit logs.</p>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <div className="flex items-center gap-2 text-accent">
                  <Lock className="h-5 w-5" />
                  <span className="text-xs font-semibold uppercase tracking-wider">Privacy & Student Safety</span>
                </div>
                <CardTitle>Designed for Responsible School Adoption</CardTitle>
              </CardHeader>
              <CardContent className="space-y-3 text-sm text-muted-foreground">
                <div className="flex items-start gap-2.5">
                  <Sparkles className="mt-0.5 h-4 w-4 shrink-0 text-accent" />
                  <span>Positive personal milestones without public student leaderboards or shaming.</span>
                </div>
                <div className="flex items-start gap-2.5">
                  <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-accent" />
                  <span>Strict school-level Row Level Security (RLS) and server-side answer key protection.</span>
                </div>
                <div className="flex items-start gap-2.5">
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-accent" />
                  <span>Guardian consent tracking, accommodation timer extensions, and data retention controls.</span>
                </div>
              </CardContent>
            </Card>
          </div>
        </section>
      </main>

      <PublicFooter />
    </div>
  );
}
