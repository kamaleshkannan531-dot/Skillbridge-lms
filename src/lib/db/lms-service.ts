import crypto from "crypto";
import { readLocalDb, writeLocalDb } from "@/lib/db/demo-store";
import { hashPassword } from "@/lib/security/password";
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

export function getStudentDashboardData(user: UserProfile): StudentDashboardSummary {
  const db = readLocalDb();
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

  // Assignments pending submission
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

  // Assessments with remaining attempts or not yet passed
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

  // Weekly learning activity (derived from real lessonProgress timestamps over last 7 days)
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

  const certificate =
    course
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

/**
 * Evaluates and unlocks non-ranking personal learning milestones and certificates when progress updates.
 */
export function evaluateStudentMilestones(studentId: string, schoolId: string) {
  const db = readLocalDb();
  const student = db.profiles.find((p) => p.id === studentId && p.schoolId === schoolId);
  if (!student) return;

  const course = db.courses.find((c) => c.schoolId === schoolId && c.isPublished);
  if (!course) return;

  const modules = db.modules.filter((m) => m.courseId === course.id && m.schoolId === schoolId);
  const completedLessonIds = new Set(
    db.lessonProgress
      .filter((lp) => lp.studentId === studentId && lp.schoolId === schoolId && lp.isCompleted)
      .map((lp) => lp.lessonId)
  );

  let completedModulesCount = 0;
  let totalLessons = 0;
  let completedLessons = 0;

  for (const mod of modules) {
    const modLessons = db.lessons.filter((l) => l.moduleId === mod.id && l.isPublished);
    totalLessons += modLessons.length;
    const doneCount = modLessons.filter((l) => completedLessonIds.has(l.id)).length;
    completedLessons += doneCount;
    if (modLessons.length > 0 && doneCount === modLessons.length) {
      completedModulesCount += 1;
    }
  }

  const completionPct = totalLessons > 0 ? Math.round((completedLessons / totalLessons) * 100) : 0;
  const passedAssessmentsCount = db.attempts.filter(
    (at) => at.studentId === studentId && at.schoolId === schoolId && at.passed
  ).length;

  const existingUnlocked = new Set(
    db.studentAchievements
      .filter((sa) => sa.studentId === studentId && sa.schoolId === schoolId)
      .map((sa) => sa.achievementId)
  );

  for (const ach of db.achievements) {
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

    if (met) {
      db.studentAchievements.push({
        id: `sa-${crypto.randomUUID()}`,
        schoolId,
        studentId,
        achievementId: ach.id,
        unlockedAt: new Date().toISOString(),
      });
    }
  }

  // Auto-issue certificate if completion meets threshold and final exam (if any) is passed
  const finalAssessment = db.assessments.find(
    (a) => a.courseId === course.id && a.schoolId === schoolId && a.isFinalExam && a.isPublished
  );
  const passedFinal = finalAssessment
    ? db.attempts.some(
        (at) =>
          at.studentId === studentId &&
          at.assessmentId === finalAssessment.id &&
          at.passed
      )
    : true;

  const existingCert = db.certificates.find(
    (c) => c.studentId === studentId && c.courseId === course.id && !c.revokedAt
  );

  if (!existingCert && completionPct >= course.certificateMinCompletion && passedFinal) {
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

  writeLocalDb(db);
}

export function getModuleWithDetails(
  moduleId: string,
  user: UserProfile
): {
  module: CourseModule;
  lessons: Array<Lesson & { isCompleted: boolean }>;
  assessments: Assessment[];
  assignments: Assignment[];
  isModuleCompleted: boolean;
} | null {
  const db = readLocalDb();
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

  return {
    module: mod,
    lessons,
    assessments,
    assignments,
    isModuleCompleted,
  };
}

export function getLessonContentForBand(lesson: Lesson, band: GradeBand | null | undefined): string {
  if (band === "6-8") return lesson.content6_8;
  if (band === "11-12") return lesson.content11_12;
  return lesson.content9_10;
}

export function getTeacherDashboardData(teacher: UserProfile) {
  const db = readLocalDb();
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
  const pendingSubmissions: Array<Submission & { studentName: string; assignmentTitle: string }> = db.submissions
    .filter((s) => s.schoolId === teacher.schoolId && s.status === "submitted" && myStudentIds.has(s.studentId))
    .map((s) => {
      const stu = db.profiles.find((p) => p.id === s.studentId);
      const asg = db.assignments.find((a) => a.id === s.assignmentId);
      return {
        ...s,
        studentName: stu?.fullName ?? "Student",
        assignmentTitle: asg?.title ?? "Assignment",
      };
    });

  const pendingAttempts: Array<AssessmentAttempt & { studentName: string; assessmentTitle: string }> = db.attempts
    .filter((at) => at.schoolId === teacher.schoolId && at.status === "submitted" && myStudentIds.has(at.studentId))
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

export function getAdminDashboardData(admin: UserProfile) {
  const db = readLocalDb();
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

  // Completion by class band for analytics chart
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
    profiles: profiles.map(({ passwordHash: _p, ...safe }) => {
      void _p;
      return safe;
    }),
    classes,
    sections,
    modules,
    certificates,
    announcements: db.announcements.filter((a) => a.schoolId === admin.schoolId),
    auditLogs,
  };
}

export function createStudentAccountInDb(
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
) {
  const db = readLocalDb();
  const normalizedEmail = input.email.trim().toLowerCase();
  if (db.profiles.some((p) => p.email.toLowerCase() === normalizedEmail)) {
    throw new Error(`Email ${normalizedEmail} is already registered.`);
  }

  const newId = `usr-${crypto.randomUUID()}`;
  const cls = input.classId ? db.classes.find((c) => c.id === input.classId) : null;
  const resolvedBand = input.gradeBand ?? cls?.gradeBand ?? (input.role === "student" ? "9-10" : null);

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
    guardianConsentStatus: input.guardianConsentStatus ?? (input.role === "student" ? "pending" : "not_required"),
    guardianContactMasked: input.guardianContactMasked ?? null,
    guardianConsentAt: input.guardianConsentStatus === "verified" ? new Date().toISOString() : null,
    preferredTheme: "light" as const,
    isActive: true,
    createdAt: new Date().toISOString(),
    passwordHash: hashPassword(input.password || "SkillBridge@2026"),
  };

  db.profiles.push(newProfile);

  // Auto-enroll students in published CDS course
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
