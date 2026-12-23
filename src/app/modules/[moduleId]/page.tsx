import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { LmsShell } from "@/components/layout/lms-shell";
import { ModuleExplorerClient } from "@/components/lms/module-explorer-client";
import { getAuthContext } from "@/lib/auth/session";
import { getModuleWithDetails } from "@/lib/db/lms-service";

export const dynamic = "force-dynamic";

export default async function ModuleDetailPage({
  params,
}: {
  params: Promise<{ moduleId: string }>;
}) {
  const ctx = await getAuthContext();
  if (!ctx) redirect("/login");

  const { moduleId } = await params;
  const details = await getModuleWithDetails(moduleId, ctx.user);
  if (!details) notFound();

  return (
    <LmsShell user={ctx.user} schoolName={ctx.schoolName}>
      <div className="mx-auto max-w-6xl space-y-4">
        <Link
          href="/curriculum"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-muted-foreground hover:text-foreground"
        >
          <ArrowLeft className="h-4 w-4" /> Back to Curriculum
        </Link>
        <ModuleExplorerClient
          courseId={details.module.courseId}
          mod={details.module}
          lessons={details.lessons}
          assessments={details.assessments}
          assignments={details.assignments}
          defaultBand={ctx.user.gradeBand ?? "9-10"}
          isModuleCompleted={details.isModuleCompleted}
        />
      </div>
    </LmsShell>
  );
}
