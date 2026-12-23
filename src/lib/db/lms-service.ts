import crypto from "crypto";
import { readLocalDb, writeLocalDb } from "@/lib/db/demo-store";
import { loadSchoolSnapshot, isSupabaseDbEnabled } from "@/lib/db/repository";
import { hashPassword } from "@/lib/security/password";
import { createSupabaseAdminClient } from "@/lib/supabase/server";
import type {
  Announcement,
  Assessment,
  AssessmentAttempt,
  Assignment,
  Certificate,
  Course,
  CourseModule,
  GradeBand,
  GradeEntry,
  Lesson,
  Submission,
  UserProfile,
} from "@/types/lms";

export interface StudentDashboardSummary {
  course: Course | null;
  overallCompletionPercentage: number;
  completedLessonsCount: number;
  totalLessonsCount: number;
  completedModulesCount: number;
  totalModulesCount: number;
  pendingAssignmentsCount: number;
  upcomingAssessmentsCount: number;
  continueLearning: {
    courseId: string;
    moduleId: string;
    moduleTitle: string;
    lessonId: string;
    lessonTitle: string;
  } | null;
  weeklyActivity: Array<{ day: string; minutes: number; lessons: number }>;
  recentGrades: GradeEntry[];
  recentAnnouncements: Announcement[];
  upcomingAssessments: Assessment[];
  pendingAssignments: Assignment[];
  unlockedAchievementsCount: number;
  totalAchievementsCount: number;
  certificateEligible: boolean;
  certificate: Certificate | null;
}

export async function getStudentDashboardData(user: UserProfile): Promise<StudentDashboardSummary> {
  const db = await loadSchoolSnapshot(user.schoolId);
  const schoolCourses = db.courses.filter((c) => c.schoolId === user.schoolId && c.isPublished);
  const course = schoolCourses[0] ?? null;

  const modules = course
    ? db.modules
        .filter((m) => m.courseId === course.id && m.schoolId === user.schoolId && m.isPublished)
        .sort((a, b) => a.orderIndex - b.orderIndex)
    : [];

  const moduleIds = new Set(modules.map((m) => m.id));
  const lessons = db.lessons
    .filter((l) => moduleIds.has(l.moduleId) && l.schoolId === user.schoolId && l.isPublished)
    .sort((a, b) => a.orderIndex - b.orderIndex);

  const progressByLesson = new Map(
    db.lessonProgress
      .filter((lp) => lp.studentId === user.id && lp.schoolId === user.schoolId)
      .map((lp) => [lp.lessonId, lp])
  );

  const completedLessonsCount = lessons.filter((l) => progressByLesson.get(l.id)?.isCompleted).length;
  const totalLessonsCount = lessons.length;
  const overallCompletionPercentage =
    totalLessonsCount > 0 ? Math.round((completedLessonsCount / totalLessonsCount) * 100) : 0;

  let completedModulesCount = 0;
  let continueLearning: StudentDashboardSummary["continueLearning"] = null;

  for (const mod of modules) {
    const modLessons = lessons.filter((l) => l.moduleId === mod.id);
    const allDone = modLessons.length > 0 && modLessons.every((l) => progressByLesson.get(l.id)?.isCompleted);
    if (allDone) {
      completedModulesCount += 1;
    } else if (!continueLearning && course) {
      const nextLesson = modLessons.find((l) => !progressByLesson.get(l.id)?.isCompleted) ?? modLessons[0];
      if (nextLesson) {
        continueLearning = {
          courseId: course.id,
          moduleId: mod.id,
          moduleTitle: mod.title,
          lessonId: nextLesson.id,
          lessonTitle: nextLesson.title,
        };
      }
    }
  }

  if (!continueLearning && course && modules[0]) {
    const fallbackLesson = lessons.find((l) => l.moduleId === modules[0].id);
    if (fallbackLesson) {
      continueLearning = {
        courseId: course.id,
        moduleId: modules[0].id,
        moduleTitle: modules[0].title,
        lessonId: fallbackLesson.id,
        lessonTitle: fallbackLesson.title,
      };
    }
  }

  const schoolAssignments = db.assignments.filter(
    (a) =>
      a.schoolId === user.schoolId &&
      a.isPublished &&
      (!a.targetGradeBand || !user.gradeBand || a.targetGradeBand === user.gradeBand)
  );
  const submittedAssignmentIds = new Set(
    db.submissions
      .filter((s) => s.studentId === user.id && s.schoolId === user.schoolId)
      .map((s) => s.assignmentId)
  );
  const pendingAssignments = schoolAssignments.filter((a) => !submittedAssignmentIds.has(a.id));

  const schoolAssessments = db.assessments.filter(
    (a) =>
      a.schoolId === user.schoolId &&
      a.isPublished &&
      (!a.targetGradeBand || !user.gradeBand || a.targetGradeBand === user.gradeBand)
  );
  const studentAttempts = db.attempts.filter(
    (at) => at.studentId === user.id && at.schoolId === user.schoolId
  );
  const upcomingAssessments = schoolAssessments.filter((assess) => {
    const myAttempts = studentAttempts.filter((at) => at.assessmentId === assess.id);
    const hasPassed = myAttempts.some((at) => at.passed);
    return !hasPassed && myAttempts.length < assess.maxAttempts;
  });

  const dayNames = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
  const now = new Date();
  const weeklyActivity: StudentDashboardSummary["weeklyActivity"] = [];
  for (let offset = 6; offset >= 0; offset -= 1) {
    const d = new Date(now.getTime() - offset * 86_400_000);
    const dayKey = d.toISOString().slice(0, 10);
    const dayProgress = db.lessonProgress.filter(
      (lp) =>
        lp.studentId === user.id &&
        lp.schoolId === user.schoolId &&
        lp.lastAccessedAt.slice(0, 10) === dayKey
    );
    const minutes = dayProgress.reduce(
      (acc, lp) => acc + Math.max(5, Math.round(lp.timeSpentSeconds / 60)),
      0
    );
    weeklyActivity.push({
      day: dayNames[d.getDay()],
      minutes,
      lessons: dayProgress.length,
    });
  }

  const recentGrades = db.grades
    .filter((g) => g.studentId === user.id && g.schoolId === user.schoolId)
    .sort((a, b) => new Date(b.gradedAt).getTime() - new Date(a.gradedAt).getTime())
    .slice(0, 5);

  const recentAnnouncements = db.announcements
    .filter(
      (an) =>
        an.schoolId === user.schoolId &&
        (!an.audienceRole || an.audienceRole === user.role)
    )
    .sort((a, b) => {
      if (a.isPinned !== b.isPinned) return a.isPinned ? -1 : 1;
      return new Date(b.publishedAt).getTime() - new Date(a.publishedAt).getTime();
    })
    .slice(0, 4);

  const unlockedAchievementsCount = db.studentAchievements.filter(
    (sa) => sa.studentId === user.id && sa.schoolId === user.schoolId
  ).length;
  const totalAchievementsCount = db.achievements.filter(
    (a) => !a.schoolId || a.schoolId === user.schoolId
  ).length;

  const certificate = course
    ? db.certificates.find(
        (c) =>
          c.studentId === user.id &&
          c.courseId === course.id &&
          c.schoolId === user.schoolId &&
          !c.revokedAt
      ) ?? null
    : null;

  const finalAssessment = schoolAssessments.find((a) => a.isFinalExam);
  const passedFinal = finalAssessment
    ? studentAttempts.some((at) => at.assessmentId === finalAssessment.id && at.passed)
    : true;

  const certificateEligible = Boolean(
    course && overallCompletionPercentage >= course.certificateMinCompletion && passedFinal
  );

  return {
    course,
    overallCompletionPercentage,
    completedLessonsCount,
    totalLessonsCount,
    completedModulesCount,
    totalModulesCount: modules.length,
    pendingAssignmentsCount: pendingAssignments.length,
    upcomingAssessmentsCount: upcomingAssessments.length,
    continueLearning,
    weeklyActivity,
    recentGrades,
    recentAnnouncements,
    upcomingAssessments: upcomingAssessments.slice(0, 4),
    pendingAssignments: pendingAssignments.slice(0, 4),
    unlockedAchievementsCount,
    totalAchievementsCount,
    certificateEligible,
    certificate,
  };
}

export async function evaluateStudentMilestones(studentId: string, schoolId: string) {
  const snapshot = await loadSchoolSnapshot(schoolId);
  const student = snapshot.profiles.find((p) => p.id === studentId && p.schoolId === schoolId);
  const course = snapshot.courses.find((c) => c.schoolId === schoolId && c.isPublished);
  if (!student || !course) return;

  const modules = snapshot.modules.filter((m) => m.courseId === course.id && m.schoolId === schoolId);
  const completedLessonIds = new Set(
    snapshot.lessonProgress
      .filter((lp) => lp.studentId === studentId && lp.schoolId === schoolId && lp.isCompleted)
      .map((lp) => lp.lessonId)
  );

  let completedModulesCount = 0;
  let totalLessons = 0;
  let completedLessons = 0;

  for (const mod of modules) {
    const modLessons = snapshot.lessons.filter((l) => l.moduleId === mod.id && l.isPublished);
    totalLessons += modLessons.length;
    const doneCount = modLessons.filter((l) => completedLessonIds.has(l.id)).length;
    completedLessons += doneCount;
    if (modLessons.length > 0 && doneCount === modLessons.length) {
      completedModulesCount += 1;
    }
  }

  const completionPct = totalLessons > 0 ? Math.round((completedLessons / totalLessons) * 100) : 0;
  const passedAssessmentsCount = snapshot.attempts.filter(
    (at) => at.studentId === studentId && at.schoolId === schoolId && at.passed
  ).length;

  const existingUnlocked = new Set(
    snapshot.studentAchievements
      .filter((sa) => sa.studentId === studentId && sa.schoolId === schoolId)
      .map((sa) => sa.achievementId)
  );

  const newlyUnlockedIds: string[] = [];
  for (const ach of snapshot.achievements) {
    if (ach.schoolId && ach.schoolId !== schoolId) continue;
    if (existingUnlocked.has(ach.id)) continue;

    let met = false;
    if (ach.milestoneType === "module_count" && completedModulesCount >= ach.threshold) {
      met = true;
    } else if (ach.milestoneType === "assessment_pass" && passedAssessmentsCount >= ach.threshold) {
      met = true;
    } else if (
      ach.milestoneType === "course_complete" &&
      completionPct >= course.certificateMinCompletion
    ) {
      met = true;
    }
    if (met) newlyUnlockedIds.push(ach.id);
  }

  const finalAssessment = snapshot.assessments.find(
    (a) => a.courseId === course.id && a.schoolId === schoolId && a.isFinalExam && a.isPublished
  );
  const passedFinal = finalAssessment
    ? snapshot.attempts.some(
        (at) => at.studentId === studentId && at.assessmentId === finalAssessment.id && at.passed
      )
    : true;

  const existingCert = snapshot.certificates.find(
    (c) => c.studentId === studentId && c.courseId === course.id && !c.revokedAt
  );
  const shouldIssueCert = !existingCert && completionPct >= course.certificateMinCompletion && passedFinal;

  if (isSupabaseDbEnabled()) {
    const supabase = createSupabaseAdminClient();
    for (const achId of newlyUnlockedIds) {
      await supabase.from("student_achievements").upsert({
        school_id: schoolId,
        student_id: studentId,
        achievement_id: achId,
      });
    }

    if (shouldIssueCert) {
      const school = snapshot.schools.find((s) => s.id === schoolId);
      const certCode = `SB-${(school?.code ?? "SCH").slice(0, 6)}-${new Date().getFullYear()}-${crypto
        .randomBytes(2)
        .toString("hex")
        .toUpperCase()}`;

      await supabase.from("certificates").upsert({
        school_id: schoolId,
        student_id: studentId,
        course_id: course.id,
        certificate_code: certCode,
        student_name_snapshot: student.fullName,
        school_name_snapshot: school?.name ?? "SkillBridge Partner School",
        course_title_snapshot: course.title,
        completion_percentage: completionPct,
      });
    }
    return;
  }

  const db = readLocalDb();
  for (const achId of newlyUnlockedIds) {
    db.studentAchievements.push({
      id: `sa-${crypto.randomUUID()}`,
      schoolId,
      studentId,
      achievementId: achId,
      unlockedAt: new Date().toISOString(),
    });
  }
  if (shouldIssueCert) {
    const school = db.schools.find((s) => s.id === schoolId);
    const certCode = `SB-${(school?.code ?? "SCH").slice(0, 6)}-${new Date().getFullYear()}-${crypto
      .randomBytes(2)
      .toString("hex")
      .toUpperCase()}`;

    db.certificates.push({
      id: `cert-${crypto.randomUUID()}`,
      schoolId,
      studentId,
      courseId: course.id,
      certificateCode: certCode,
      studentNameSnapshot: student.fullName,
      schoolNameSnapshot: school?.name ?? "SkillBridge Partner School",
      courseTitleSnapshot: course.title,
      completionPercentage: completionPct,
      issuedAt: new Date().toISOString(),
      revokedAt: null,
    });
  }
  if (newlyUnlockedIds.length > 0 || shouldIssueCert) {
    writeLocalDb(db);
  }
}

export async function getModuleWithDetails(
  moduleId: string,
  user: UserProfile
): Promise<{
  module: CourseModule;
  lessons: Array<Lesson & { isCompleted: boolean }>;
  assessments: Assessment[];
  assignments: Assignment[];
  isModuleCompleted: boolean;
} | null> {
  const db = await loadSchoolSnapshot(user.schoolId);
  const mod = db.modules.find((m) => m.id === moduleId && m.schoolId === user.schoolId);
  if (!mod) return null;

  const completedSet = new Set(
    db.lessonProgress
      .filter((lp) => lp.studentId === user.id && lp.moduleId === mod.id && lp.isCompleted)
      .map((lp) => lp.lessonId)
  );

  const lessons = db.lessons
    .filter((l) => l.moduleId === mod.id && l.schoolId === user.schoolId)
    .sort((a, b) => a.orderIndex - b.orderIndex)
    .map((l) => ({
      ...l,
      isCompleted: completedSet.has(l.id),
    }));

  const assessments = db.assessments.filter(
    (a) => a.moduleId === mod.id && a.schoolId === user.schoolId && a.isPublished
  );
  const assignments = db.assignments.filter(
    (a) => a.moduleId === mod.id && a.schoolId === user.schoolId && a.isPublished
  );

  const isModuleCompleted = lessons.length > 0 && lessons.every((l) => l.isCompleted);

  return { module: mod, lessons, assessments, assignments, isModuleCompleted };
}

export async function getTeacherDashboardData(teacher: UserProfile) {
  const db = await loadSchoolSnapshot(teacher.schoolId);
  const mySections = db.sections.filter(
    (s) => s.schoolId === teacher.schoolId && s.teacherId === teacher.id
  );
  const mySectionIds = new Set(mySections.map((s) => s.id));
  const myStudents = db.profiles.filter(
    (p) =>
      p.schoolId === teacher.schoolId &&
      p.role === "student" &&
      (mySectionIds.size === 0 || (p.sectionId && mySectionIds.has(p.sectionId)))
  );

  const myStudentIds = new Set(myStudents.map((s) => s.id));
  const pendingSubmissions: Array<Submission & { studentName: string; assignmentTitle: string }> =
    db.submissions
      .filter(
        (s) =>
          s.schoolId === teacher.schoolId &&
          s.status === "submitted" &&
          myStudentIds.has(s.studentId)
      )
      .map((s) => {
        const stu = db.profiles.find((p) => p.id === s.studentId);
        const asg = db.assignments.find((a) => a.id === s.assignmentId);
        return {
          ...s,
          studentName: stu?.fullName ?? "Student",
          assignmentTitle: asg?.title ?? "Assignment",
        };
      });

  const pendingAttempts: Array<AssessmentAttempt & { studentName: string; assessmentTitle: string }> =
    db.attempts
      .filter(
        (at) =>
          at.schoolId === teacher.schoolId &&
          at.status === "submitted" &&
          myStudentIds.has(at.studentId)
      )
      .map((at) => {
        const stu = db.profiles.find((p) => p.id === at.studentId);
        const assess = db.assessments.find((a) => a.id === at.assessmentId);
        return {
          ...at,
          studentName: stu?.fullName ?? "Student",
          assessmentTitle: assess?.title ?? "Assessment",
        };
      });

  const totalLessons = db.lessons.filter((l) => l.schoolId === teacher.schoolId && l.isPublished).length;
  const studentRows = myStudents.map((stu) => {
    const cls = db.classes.find((c) => c.id === stu.classId);
    const sec = db.sections.find((s) => s.id === stu.sectionId);
    const done = db.lessonProgress.filter(
      (lp) => lp.studentId === stu.id && lp.isCompleted
    ).length;
    const stuGrades = db.grades.filter((g) => g.studentId === stu.id);
    const avgScore =
      stuGrades.length > 0
        ? Math.round(stuGrades.reduce((sum, g) => sum + g.percentage, 0) / stuGrades.length)
        : 0;

    return {
      id: stu.id,
      fullName: stu.fullName,
      admissionId: stu.admissionOrStaffId,
      className: cls?.name ?? "—",
      sectionName: sec?.name ?? "—",
      gradeBand: stu.gradeBand ?? "9-10",
      completionPct: totalLessons > 0 ? Math.round((done / totalLessons) * 100) : 0,
      avgScore,
    };
  });

  return {
    sections: mySections,
    classes: db.classes.filter((c) => c.schoolId === teacher.schoolId),
    students: studentRows,
    pendingSubmissions,
    pendingAttempts,
    modules: db.modules
      .filter((m) => m.schoolId === teacher.schoolId)
      .sort((a, b) => a.orderIndex - b.orderIndex),
    assignments: db.assignments.filter((a) => a.schoolId === teacher.schoolId),
    assessments: db.assessments.filter((a) => a.schoolId === teacher.schoolId),
  };
}

export async function getAdminDashboardData(admin: UserProfile) {
  const db = await loadSchoolSnapshot(admin.schoolId);
  const school = db.schools.find((s) => s.id === admin.schoolId);
  const profiles = db.profiles.filter((p) => p.schoolId === admin.schoolId);
  const students = profiles.filter((p) => p.role === "student");
  const teachers = profiles.filter((p) => p.role === "teacher");
  const classes = db.classes.filter((c) => c.schoolId === admin.schoolId);
  const sections = db.sections.filter((s) => s.schoolId === admin.schoolId);
  const modules = db.modules
    .filter((m) => m.schoolId === admin.schoolId)
    .sort((a, b) => a.orderIndex - b.orderIndex);
  const certificates = db.certificates.filter((c) => c.schoolId === admin.schoolId);
  const auditLogs = db.auditLogs
    .filter((a) => a.schoolId === admin.schoolId)
    .slice(0, 20);

  const bandDistribution = (["6-8", "9-10", "11-12"] as GradeBand[]).map((band) => {
    const bandStudents = students.filter((s) => s.gradeBand === band);
    const totalLessons = db.lessons.filter((l) => l.schoolId === admin.schoolId && l.isPublished).length;
    const avgCompletion =
      bandStudents.length > 0 && totalLessons > 0
        ? Math.round(
            bandStudents.reduce((acc, s) => {
              const done = db.lessonProgress.filter(
                (lp) => lp.studentId === s.id && lp.isCompleted
              ).length;
              return acc + (done / totalLessons) * 100;
            }, 0) / bandStudents.length
          )
        : 0;
    return {
      band: `Classes ${band}`,
      students: bandStudents.length,
      avgCompletion,
    };
  });

  return {
    school,
    counts: {
      students: students.length,
      teachers: teachers.length,
      classes: classes.length,
      sections: sections.length,
      modules: modules.length,
      certificates: certificates.length,
    },
    bandDistribution,
    profiles,
    classes,
    sections,
    modules,
    certificates,
    announcements: db.announcements.filter((a) => a.schoolId === admin.schoolId),
    auditLogs,
  };
}

export async function createStudentAccountInDb(
  actor: UserProfile,
  input: {
    fullName: string;
    email: string;
    role: "student" | "teacher" | "admin";
    admissionOrStaffId: string;
    classId?: string | null;
    sectionId?: string | null;
    gradeBand?: GradeBand | null;
    accommodationExtraMinutes?: number;
    guardianConsentStatus?: "pending" | "verified" | "not_required";
    guardianContactMasked?: string | null;
    password?: string;
  }
): Promise<UserProfile> {
  const normalizedEmail = input.email.trim().toLowerCase();
  const snapshot = await loadSchoolSnapshot(actor.schoolId);
  const cls = input.classId ? snapshot.classes.find((c) => c.id === input.classId) : null;
  const resolvedBand = input.gradeBand ?? cls?.gradeBand ?? (input.role === "student" ? "9-10" : null);

  if (isSupabaseDbEnabled()) {
    const supabase = createSupabaseAdminClient();
    const { data: authData, error: authErr } = await supabase.auth.admin.createUser({
      email: normalizedEmail,
      password: input.password || "SkillBridge@2026",
      email_confirm: true,
      user_metadata: { full_name: input.fullName.trim(), role: input.role },
    });

    if (authErr || !authData.user) {
      throw new Error(authErr?.message ?? `Email ${normalizedEmail} could not be created.`);
    }

    const userId = authData.user.id;
    const { data: profRow, error: profErr } = await supabase
      .from("profiles")
      .insert({
        id: userId,
        school_id: actor.schoolId,
        role: input.role,
        full_name: input.fullName.trim(),
        email: normalizedEmail,
        admission_or_staff_id: input.admissionOrStaffId.trim(),
        class_id: input.classId ?? null,
        section_id: input.sectionId ?? null,
        grade_band: resolvedBand,
        accommodation_extra_minutes: input.accommodationExtraMinutes ?? 0,
        guardian_consent_status:
          input.guardianConsentStatus ?? (input.role === "student" ? "pending" : "not_required"),
        guardian_contact_masked: input.guardianContactMasked ?? null,
        guardian_consent_at:
          input.guardianConsentStatus === "verified" ? new Date().toISOString() : null,
        is_active: true,
      })
      .select("*")
      .single();

    if (profErr || !profRow) {
      throw new Error(profErr?.message ?? "Profile insert failed.");
    }

    if (input.role === "student") {
      const course = snapshot.courses.find((c) => c.schoolId === actor.schoolId && c.isPublished);
      if (course) {
        await supabase.from("enrollments").insert({
          school_id: actor.schoolId,
          course_id: course.id,
          student_id: userId,
          section_id: input.sectionId ?? null,
          status: "active",
        });
      }
    }

    await supabase.from("audit_logs").insert({
      school_id: actor.schoolId,
      actor_id: actor.id,
      actor_role: actor.role,
      action: "CREATE_USER",
      entity_type: "profile",
      entity_id: userId,
      metadata: { role: input.role, email: normalizedEmail },
    });

    return {
      id: profRow.id,
      schoolId: profRow.school_id,
      role: profRow.role,
      fullName: profRow.full_name,
      email: profRow.email,
      admissionOrStaffId: profRow.admission_or_staff_id,
      classId: profRow.class_id,
      sectionId: profRow.section_id,
      gradeBand: profRow.grade_band,
      accommodationExtraMinutes: profRow.accommodation_extra_minutes ?? 0,
      guardianConsentStatus: profRow.guardian_consent_status,
      guardianContactMasked: profRow.guardian_contact_masked,
      guardianConsentAt: profRow.guardian_consent_at,
      preferredTheme: profRow.preferred_theme ?? "light",
      isActive: profRow.is_active,
      createdAt: profRow.created_at,
    };
  }

  const db = readLocalDb();
  if (db.profiles.some((p) => p.email.toLowerCase() === normalizedEmail)) {
    throw new Error(`Email ${normalizedEmail} is already registered.`);
  }

  const newId = `usr-${crypto.randomUUID()}`;
  const newProfile = {
    id: newId,
    schoolId: actor.schoolId,
    role: input.role,
    fullName: input.fullName.trim(),
    email: normalizedEmail,
    admissionOrStaffId: input.admissionOrStaffId.trim(),
    classId: input.classId ?? null,
    sectionId: input.sectionId ?? null,
    gradeBand: resolvedBand,
    accommodationExtraMinutes: input.accommodationExtraMinutes ?? 0,
    guardianConsentStatus:
      input.guardianConsentStatus ?? (input.role === "student" ? "pending" : "not_required"),
    guardianContactMasked: input.guardianContactMasked ?? null,
    guardianConsentAt: input.guardianConsentStatus === "verified" ? new Date().toISOString() : null,
    preferredTheme: "light" as const,
    isActive: true,
    createdAt: new Date().toISOString(),
    passwordHash: hashPassword(input.password || "SkillBridge@2026"),
  };

  db.profiles.push(newProfile);

  if (input.role === "student") {
    const course = db.courses.find((c) => c.schoolId === actor.schoolId && c.isPublished);
    if (course) {
      db.enrollments.push({
        id: `enr-${crypto.randomUUID()}`,
        schoolId: actor.schoolId,
        courseId: course.id,
        studentId: newId,
        sectionId: input.sectionId ?? null,
        status: "active",
        enrolledAt: new Date().toISOString(),
        completedAt: null,
      });
    }
  }

  db.auditLogs.unshift({
    id: `audit-${crypto.randomUUID()}`,
    schoolId: actor.schoolId,
    actorId: actor.id,
    actorRole: actor.role,
    action: "CREATE_USER",
    entityType: "profile",
    entityId: newId,
    metadata: { role: input.role, email: normalizedEmail },
    createdAt: new Date().toISOString(),
  });

  writeLocalDb(db);
  const { passwordHash: _p, ...safe } = newProfile;
  void _p;
  return safe;
}
