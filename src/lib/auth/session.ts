import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { readLocalDb, writeLocalDb } from "@/lib/db/demo-store";
import { signSessionToken, verifyPassword, verifySessionToken } from "@/lib/security/password";
import { createSupabaseServerClient, isSupabaseServerConfigured } from "@/lib/supabase/server";
import type { UserProfile, UserRole } from "@/types/lms";

export const SESSION_COOKIE_NAME = "sb_lms_session";

export interface AuthContext {
  user: UserProfile;
  schoolName: string;
  mode: "supabase" | "demo";
}

export async function getAuthContext(): Promise<AuthContext | null> {
  if (isSupabaseServerConfigured()) {
    try {
      const supabase = await createSupabaseServerClient();
      const {
        data: { user: authUser },
      } = await supabase.auth.getUser();

      if (authUser) {
        const { data: profile } = await supabase
          .from("profiles")
          .select("*, schools(name)")
          .eq("id", authUser.id)
          .single();

        if (profile && profile.is_active) {
          return {
            mode: "supabase",
            schoolName: (profile.schools as { name?: string } | null)?.name ?? "SkillBridge School",
            user: {
              id: profile.id,
              schoolId: profile.school_id,
              role: profile.role,
              fullName: profile.full_name,
              email: profile.email,
              admissionOrStaffId: profile.admission_or_staff_id,
              classId: profile.class_id,
              sectionId: profile.section_id,
              gradeBand: profile.grade_band,
              accommodationExtraMinutes: profile.accommodation_extra_minutes ?? 0,
              guardianConsentStatus: profile.guardian_consent_status,
              guardianContactMasked: profile.guardian_contact_masked,
              guardianConsentAt: profile.guardian_consent_at,
              preferredTheme: profile.preferred_theme ?? "light",
              isActive: profile.is_active,
              deletionRequestedAt: profile.deletion_requested_at,
              createdAt: profile.created_at,
            },
          };
        }
      }
    } catch {
      // Fall through to demo session check if configured only partially
    }
  }

  const cookieStore = await cookies();
  const rawToken = cookieStore.get(SESSION_COOKIE_NAME)?.value;
  const payload = verifySessionToken(rawToken);
  if (!payload) return null;

  const db = readLocalDb();
  const profile = db.profiles.find(
    (p) => p.id === payload.userId && p.schoolId === payload.schoolId && p.isActive
  );
  if (!profile) return null;

  const school = db.schools.find((s) => s.id === profile.schoolId);
  // Strip passwordHash before returning
  const { passwordHash: _omitted, ...safeProfile } = profile;
  void _omitted;

  return {
    mode: "demo",
    schoolName: school?.name ?? "Horizon Valley Public School",
    user: safeProfile,
  };
}

export async function authenticateUser(
  email: string,
  password: string
): Promise<{ success: true; context: AuthContext; token?: string } | { success: false; error: string }> {
  const normalizedEmail = email.trim().toLowerCase();

  if (isSupabaseServerConfigured()) {
    const supabase = await createSupabaseServerClient();
    const { data, error } = await supabase.auth.signInWithPassword({
      email: normalizedEmail,
      password,
    });
    if (error || !data.user) {
      return { success: false, error: "Invalid school email or password." };
    }
    const ctx = await getAuthContext();
    if (!ctx) {
      return { success: false, error: "Account profile is inactive or missing." };
    }
    return { success: true, context: ctx };
  }

  const db = readLocalDb();
  const user = db.profiles.find((p) => p.email.toLowerCase() === normalizedEmail);
  if (!user || !user.isActive) {
    return { success: false, error: "Invalid school email or password." };
  }

  const valid = verifyPassword(password, user.passwordHash);
  if (!valid) {
    return { success: false, error: "Invalid school email or password." };
  }

  const school = db.schools.find((s) => s.id === user.schoolId);
  const token = signSessionToken({
    userId: user.id,
    schoolId: user.schoolId,
    role: user.role,
  });

  db.auditLogs.unshift({
    id: `audit-${Date.now()}`,
    schoolId: user.schoolId,
    actorId: user.id,
    actorRole: user.role,
    action: "USER_LOGIN",
    entityType: "profile",
    entityId: user.id,
    metadata: { email: user.email },
    createdAt: new Date().toISOString(),
  });
  writeLocalDb(db);

  const { passwordHash: _omitted, ...safeProfile } = user;
  void _omitted;

  return {
    success: true,
    token,
    context: {
      mode: "demo",
      schoolName: school?.name ?? "Horizon Valley Public School",
      user: safeProfile,
    },
  };
}

export function requireRoleResponse(
  ctx: AuthContext | null,
  allowedRoles: UserRole[]
): NextResponse | null {
  if (!ctx) {
    return NextResponse.json({ error: "Authentication required." }, { status: 401 });
  }
  if (!allowedRoles.includes(ctx.user.role)) {
    return NextResponse.json(
      { error: "Forbidden: insufficient role permissions." },
      { status: 403 }
    );
  }
  return null;
}

export function assertSameSchool(actorSchoolId: string, resourceSchoolId: string): boolean {
  return Boolean(actorSchoolId && resourceSchoolId && actorSchoolId === resourceSchoolId);
}
