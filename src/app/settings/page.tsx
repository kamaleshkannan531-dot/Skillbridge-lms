import { redirect } from "next/navigation";
import { LmsShell } from "@/components/layout/lms-shell";
import { SettingsClient } from "@/components/lms/settings-client";
import { getAuthContext } from "@/lib/auth/session";
import { readLocalDb } from "@/lib/db/demo-store";

export const dynamic = "force-dynamic";

export default async function SettingsPage() {
  const ctx = await getAuthContext();
  if (!ctx) redirect("/login");

  const db = readLocalDb();
  const school = db.schools.find((s) => s.id === ctx.user.schoolId) ?? null;

  return (
    <LmsShell user={ctx.user} schoolName={ctx.schoolName}>
      <SettingsClient user={ctx.user} school={school} />
    </LmsShell>
  );
}
