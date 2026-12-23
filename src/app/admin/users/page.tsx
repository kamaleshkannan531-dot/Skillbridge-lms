import { redirect } from "next/navigation";
import { LmsShell } from "@/components/layout/lms-shell";
import { AdminUsersClient } from "@/components/lms/admin-users-client";
import { getAuthContext } from "@/lib/auth/session";
import { getAdminDashboardData } from "@/lib/db/lms-service";

export const dynamic = "force-dynamic";

export default async function AdminUsersPage() {
  const ctx = await getAuthContext();
  if (!ctx) redirect("/login");
  if (ctx.user.role !== "admin") redirect("/dashboard");

  const data = await getAdminDashboardData(ctx.user);

  return (
    <LmsShell user={ctx.user} schoolName={ctx.schoolName}>
      <AdminUsersClient
        profiles={data.profiles}
        classes={data.classes}
        sections={data.sections}
      />
    </LmsShell>
  );
}
