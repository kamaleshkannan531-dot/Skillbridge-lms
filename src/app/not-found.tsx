import Link from "next/link";
import { Compass } from "lucide-react";
import { PublicFooter, PublicNavbar } from "@/components/layout/public-navbar";
import { Button } from "@/components/ui/button";

export default function NotFoundPage() {
  return (
    <div className="flex min-h-screen flex-col">
      <PublicNavbar />
      <main className="flex flex-1 flex-col items-center justify-center px-4 py-20 text-center">
        <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-primary/10 text-primary">
          <Compass className="h-8 w-8" />
        </div>
        <h1 className="mt-6 text-4xl font-bold tracking-tight">404 — Page Not Found</h1>
        <p className="mt-3 max-w-md text-sm text-muted-foreground">
          The SkillBridge LMS page you requested could not be found or may have been moved.
        </p>
        <div className="mt-6 flex flex-wrap justify-center gap-3">
          <Button asChild>
            <Link href="/">Go to Homepage</Link>
          </Button>
          <Button asChild variant="outline">
            <Link href="/dashboard">Open Portal</Link>
          </Button>
        </div>
      </main>
      <PublicFooter />
    </div>
  );
}
