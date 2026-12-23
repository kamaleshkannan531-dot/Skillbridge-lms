import Link from "next/link";
import { HelpCircle, LifeBuoy, Mail, ShieldCheck } from "lucide-react";
import { PublicFooter, PublicNavbar } from "@/components/layout/public-navbar";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export default function SupportPage() {
  return (
    <div className="flex min-h-screen flex-col">
      <PublicNavbar />
      <main className="mx-auto w-full max-w-4xl flex-1 px-4 py-12 sm:px-6 space-y-8">
        <div className="space-y-2">
          <div className="flex items-center gap-2 text-secondary">
            <LifeBuoy className="h-5 w-5" />
            <span className="text-xs font-semibold uppercase tracking-wider">Help Center</span>
          </div>
          <h1 className="text-3xl font-bold">Help & Support</h1>
          <p className="text-sm text-muted-foreground">
            Guidance for students, teachers, and school administrators using SkillBridge LMS.
          </p>
        </div>

        <div className="grid gap-6 md:grid-cols-2">
          <Card>
            <CardHeader>
              <HelpCircle className="h-5 w-5 text-secondary" />
              <CardTitle className="pt-2 text-base">Frequently Asked Questions</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4 text-sm text-muted-foreground">
              <div>
                <p className="font-semibold text-foreground">How do I get my login credentials?</p>
                <p>Your school LMS administrator issues your school email and starter password. Use Forgot Password or contact your class coordinator if locked out.</p>
              </div>
              <div>
                <p className="font-semibold text-foreground">What happens if I need extra time on a quiz?</p>
                <p>Administrators can configure individual accommodation extra minutes directly on your student profile, which automatically extends your assessment timer.</p>
              </div>
              <div>
                <p className="font-semibold text-foreground">When does my Certificate unlock?</p>
                <p>Once you meet the course completion requirement (80%+) and pass the Final Assessment, your QR-verified PDF certificate is generated in the Certificates tab.</p>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <ShieldCheck className="h-5 w-5 text-accent" />
              <CardTitle className="pt-2 text-base">School Support Contacts</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4 text-sm text-muted-foreground">
              <p>
                For account resets, section transfers, guardian consent updates, or accessibility
                accommodations, please reach out to your institution&apos;s SkillBridge Coordinator.
              </p>
              <div className="rounded-xl border bg-muted/40 p-4 space-y-1">
                <p className="flex items-center gap-2 font-medium text-foreground">
                  <Mail className="h-4 w-4 text-secondary" /> support@skillbridge-lms.example
                </p>
                <p className="text-xs">Response window: Monday–Saturday, 8:30 AM – 5:00 PM IST</p>
              </div>
              <Button asChild variant="outline" className="w-full">
                <Link href="/login">Return to Portal Login</Link>
              </Button>
            </CardContent>
          </Card>
        </div>
      </main>
      <PublicFooter />
    </div>
  );
}
