import { readLocalDb, type LocalDatabaseState } from "@/lib/db/demo-store";
import {
  mapAchievement,
  mapAnnouncement,
  mapAssessment,
  mapAssignment,
  mapAttempt,
  mapAuditLog,
  mapCertificate,
  mapClass,
  mapCourse,
  mapGrade,
  mapLesson,
  mapLessonProgress,
  mapModule,
  mapProfile,
  mapQuestion,
  mapQuestionOption,
  mapSchool,
  mapSection,
  mapStudentAchievement,
  mapStudentAnswer,
  mapSubmission,
} from "@/lib/db/supabase-mappers";
import { createSupabaseAdminClient, isSupabaseServerConfigured } from "@/lib/supabase/server";

export type SchoolSnapshot = Omit<LocalDatabaseState, "profiles" | "studyMaterials"> & {
  profiles: Array<LocalDatabaseState["profiles"][number] extends infer U ? Omit<U, "passwordHash"> : never>;
  studyMaterials: LocalDatabaseState["studyMaterials"];
};

export function isSupabaseDbEnabled(): boolean {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  return Boolean(
    isSupabaseServerConfigured() &&
      serviceKey &&
      !serviceKey.includes("your-supabase-service-role-key") &&
      url
  );
}

/**
 * Loads the school-scoped snapshot from Supabase PostgreSQL when configured,
 * or from the persistent local demo database otherwise.
 * Every query is strictly scoped to `schoolId` to enforce multi-school isolation.
 */
export async function loadSchoolSnapshot(schoolId: string): Promise<SchoolSnapshot> {
  if (!isSupabaseDbEnabled()) {
    const db = readLocalDb();
    return {
      schools: db.schools.filter((s) => s.id === schoolId),
      classes: db.classes.filter((c) => c.schoolId === schoolId),
      sections: db.sections.filter((s) => s.schoolId === schoolId),
      profiles: db.profiles
        .filter((p) => p.schoolId === schoolId)
        .map(({ passwordHash: _p, ...safe }) => {
          void _p;
          return safe;
        }),
      courses: db.courses.filter((c) => c.schoolId === schoolId),
      enrollments: db.enrollments.filter((e) => e.schoolId === schoolId),
      modules: db.modules.filter((m) => m.schoolId === schoolId),
      lessons: db.lessons.filter((l) => l.schoolId === schoolId),
      lessonProgress: db.lessonProgress.filter((lp) => lp.schoolId === schoolId),
      assessments: db.assessments.filter((a) => a.schoolId === schoolId),
      questions: db.questions.filter((q) => q.schoolId === schoolId),
      questionOptions: db.questionOptions.filter((o) => o.schoolId === schoolId),
      attempts: db.attempts.filter((at) => at.schoolId === schoolId),
      studentAnswers: db.studentAnswers.filter((sa) => sa.schoolId === schoolId),
      assignments: db.assignments.filter((a) => a.schoolId === schoolId),
      submissions: db.submissions.filter((s) => s.schoolId === schoolId),
      grades: db.grades.filter((g) => g.schoolId === schoolId),
      announcements: db.announcements.filter((a) => a.schoolId === schoolId),
      certificates: db.certificates.filter((c) => c.schoolId === schoolId),
      achievements: db.achievements.filter((a) => !a.schoolId || a.schoolId === schoolId),
      studentAchievements: db.studentAchievements.filter((sa) => sa.schoolId === schoolId),
      auditLogs: db.auditLogs.filter((al) => al.schoolId === schoolId),
      studyMaterials: db.studyMaterials.filter((sm) => sm.schoolId === schoolId),
    };
  }

  const supabase = createSupabaseAdminClient();
  const [
    schoolsRes,
    classesRes,
    sectionsRes,
    profilesRes,
    coursesRes,
    enrollmentsRes,
    modulesRes,
    lessonsRes,
    progressRes,
    assessmentsRes,
    questionsRes,
    optionsRes,
    attemptsRes,
    answersRes,
    assignmentsRes,
    submissionsRes,
    gradesRes,
    announcementsRes,
    certificatesRes,
    achievementsRes,
    stuAchRes,
    auditRes,
  ] = await Promise.all([
    supabase.from("schools").select("*").eq("id", schoolId),
    supabase.from("classes").select("*").eq("school_id", schoolId),
    supabase.from("sections").select("*").eq("school_id", schoolId),
    supabase.from("profiles").select("*").eq("school_id", schoolId),
    supabase.from("courses").select("*").eq("school_id", schoolId),
    supabase.from("enrollments").select("*").eq("school_id", schoolId),
    supabase.from("modules").select("*").eq("school_id", schoolId),
    supabase.from("lessons").select("*").eq("school_id", schoolId),
    supabase.from("lesson_progress").select("*").eq("school_id", schoolId),
    supabase.from("assessments").select("*").eq("school_id", schoolId),
    supabase.from("questions").select("*").eq("school_id", schoolId),
    supabase.from("question_options").select("*").eq("school_id", schoolId),
    supabase.from("assessment_attempts").select("*").eq("school_id", schoolId),
    supabase.from("student_answers").select("*").eq("school_id", schoolId),
    supabase.from("assignments").select("*").eq("school_id", schoolId),
    supabase.from("submissions").select("*").eq("school_id", schoolId),
    supabase.from("grades").select("*").eq("school_id", schoolId),
    supabase.from("announcements").select("*").eq("school_id", schoolId),
    supabase.from("certificates").select("*").eq("school_id", schoolId),
    supabase.from("achievements").select("*").or(`school_id.is.null,school_id.eq.${schoolId}`),
    supabase.from("student_achievements").select("*").eq("school_id", schoolId),
    supabase
      .from("audit_logs")
      .select("*")
      .eq("school_id", schoolId)
      .order("created_at", { ascending: false })
      .limit(40),
  ]);

  return {
    schools: (schoolsRes.data ?? []).map(mapSchool),
    classes: (classesRes.data ?? []).map(mapClass),
    sections: (sectionsRes.data ?? []).map(mapSection),
    profiles: (profilesRes.data ?? []).map(mapProfile),
    courses: (coursesRes.data ?? []).map(mapCourse),
    enrollments: (enrollmentsRes.data ?? []).map((r) => ({
      id: r.id,
      schoolId: r.school_id,
      courseId: r.course_id,
      studentId: r.student_id,
      sectionId: r.section_id ?? null,
      status: r.status,
      enrolledAt: r.enrolled_at,
      completedAt: r.completed_at ?? null,
    })),
    modules: (modulesRes.data ?? []).map(mapModule),
    lessons: (lessonsRes.data ?? []).map(mapLesson),
    lessonProgress: (progressRes.data ?? []).map(mapLessonProgress),
    assessments: (assessmentsRes.data ?? []).map(mapAssessment),
    questions: (questionsRes.data ?? []).map(mapQuestion),
    questionOptions: (optionsRes.data ?? []).map(mapQuestionOption),
    attempts: (attemptsRes.data ?? []).map(mapAttempt),
    studentAnswers: (answersRes.data ?? []).map(mapStudentAnswer),
    assignments: (assignmentsRes.data ?? []).map(mapAssignment),
    submissions: (submissionsRes.data ?? []).map(mapSubmission),
    grades: (gradesRes.data ?? []).map(mapGrade),
    announcements: (announcementsRes.data ?? []).map(mapAnnouncement),
    certificates: (certificatesRes.data ?? []).map(mapCertificate),
    achievements: (achievementsRes.data ?? []).map(mapAchievement),
    studentAchievements: (stuAchRes.data ?? []).map(mapStudentAchievement),
    auditLogs: (auditRes.data ?? []).map(mapAuditLog),
    studyMaterials: [],
  };
}
