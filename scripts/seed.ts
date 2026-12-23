import { buildDemoSeedState, writeLocalDb } from "../src/lib/db/demo-store";
import { createClient } from "@supabase/supabase-js";

async function seed() {
  const state = buildDemoSeedState();
  writeLocalDb(state);
  console.log(
    `[SkillBridge Seed] Local demo DB initialized: ${state.schools.length} school, ${state.profiles.length} users, ${state.modules.length} modules, ${state.lessons.length} lessons, ${state.assessments.length} assessments, ${state.assignments.length} assignments.`
  );

  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

  if (
    supabaseUrl &&
    serviceKey &&
    !supabaseUrl.includes("your-project-ref") &&
    !serviceKey.includes("your-supabase-service-role-key")
  ) {
    console.log("[SkillBridge Seed] Supabase credentials detected. Seeding Supabase PostgreSQL...");
    const supabase = createClient(supabaseUrl, serviceKey, {
      auth: { autoRefreshToken: false, persistSession: false },
    });

    const school = state.schools[0];
    await supabase.from("schools").upsert({
      id: school.id,
      name: school.name,
      code: school.code,
      address: school.address,
      city: school.city,
      state: school.state,
      contact_email: school.contactEmail,
      principal_name: school.principalName,
      is_demo: true,
    });

    for (const cls of state.classes) {
      await supabase.from("classes").upsert({
        id: cls.id,
        school_id: cls.schoolId,
        grade_number: cls.gradeNumber,
        name: cls.name,
        grade_band: cls.gradeBand,
        academic_year: cls.academicYear,
      });
    }

    for (const profile of state.profiles) {
      // Provision auth user if not present
      const { data: existingUsers } = await supabase.auth.admin.listUsers();
      let authId = existingUsers?.users.find((u) => u.email === profile.email)?.id;
      if (!authId) {
        const { data: created } = await supabase.auth.admin.createUser({
          email: profile.email,
          password: process.env.DEMO_SEED_PASSWORD || "DemoPass@2026",
          email_confirm: true,
          user_metadata: { full_name: profile.fullName, role: profile.role },
        });
        authId = created.user?.id;
      }

      if (authId) {
        await supabase.from("profiles").upsert({
          id: authId,
          school_id: profile.schoolId,
          role: profile.role,
          full_name: profile.fullName,
          email: profile.email,
          admission_or_staff_id: profile.admissionOrStaffId,
          class_id: profile.classId,
          grade_band: profile.gradeBand,
          accommodation_extra_minutes: profile.accommodationExtraMinutes,
          guardian_consent_status: profile.guardianConsentStatus,
          is_active: profile.isActive,
        });
      }
    }

    console.log("[SkillBridge Seed] Supabase seeding complete.");
  }
}

seed().catch((err) => {
  console.error("[SkillBridge Seed] Error:", err);
  process.exit(1);
});
