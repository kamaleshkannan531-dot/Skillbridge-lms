import { redirect } from "next/navigation";
import { LmsShell } from "@/components/layout/lms-shell";
import { AnnouncementsClient } from "@/components/lms/announcements-client";
import { getAuthContext } from "@/lib/auth/session";
import { loadSchoolSnapshot } from "@/lib/db/repository";

export const dynamic = "force-dynamic";

export default async function AnnouncementsPage() {
  const ctx = await getAuthContext();
  if (!ctx) redirect("/login");

  const db = await loadSchoolSnapshot(ctx.user.schoolId);
  const announcements = db.announcements
    .filter(
      (a) =>
        a.schoolId === ctx.user.schoolId &&
        (ctx.user.role !== "student" || !a.audienceRole || a.audienceRole === "student")
    )
    .sort((a, b) => {
      if (a.isPinned !== b.isPinned) return a.isPinned ? -1 : 1;
      return new Date(b.publishedAt).getTime() - new Date(a.publishedAt).getTime();
    });

  return (
    <LmsShell user={ctx.user} schoolName={ctx.schoolName}>
      <AnnouncementsClient
        announcements={announcements}
        canPublish={ctx.user.role === "admin" || ctx.user.role === "teacher"}
      />
    </LmsShell>
  );
}
