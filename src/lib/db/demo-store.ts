import fs from "fs";
import path from "path";
import crypto from "crypto";
import { CDS_MODULES_BLUEPRINT } from "@/lib/curriculum/seed-modules";
import { hashPassword } from "@/lib/security/password";
import type {
  Achievement,
  Announcement,
  Assessment,
  AssessmentAttempt,
  Assignment,
  AuditLog,
  Certificate,
  Course,
  CourseModule,
  GradeBand,
  GradeEntry,
  Lesson,
  LessonProgress,
  Question,
  QuestionOption,
  School,
  SchoolClass,
  Section,
  StudentAchievement,
  StudentAnswer,
  Submission,
  UserProfile,
} from "@/types/lms";

export interface StoredUserRecord extends UserProfile {
  passwordHash: string;
}

export interface LocalDatabaseState {
  schools: School[];
  classes: SchoolClass[];
  sections: Section[];
  profiles: StoredUserRecord[];
  courses: Course[];
  enrollments: Array<{
    id: string;
    schoolId: string;
    courseId: string;
    studentId: string;
    sectionId?: string | null;
    status: "active" | "completed" | "archived";
    enrolledAt: string;
    completedAt?: string | null;
  }>;
  modules: CourseModule[];
  lessons: Lesson[];
  lessonProgress: LessonProgress[];
  assessments: Assessment[];
  questions: Question[];
  questionOptions: QuestionOption[];
  attempts: AssessmentAttempt[];
  studentAnswers: StudentAnswer[];
  assignments: Assignment[];
  submissions: Submission[];
  grades: GradeEntry[];
  announcements: Announcement[];
  certificates: Certificate[];
  achievements: Achievement[];
  studentAchievements: StudentAchievement[];
  auditLogs: AuditLog[];
  studyMaterials: Array<{
    id: string;
    schoolId: string;
    moduleId: string;
    title: string;
    fileName: string;
    mimeType: string;
    contentText: string;
    uploadedBy: string;
    createdAt: string;
  }>;
}

const DB_FILE_PATH = path.join(process.cwd(), ".skillbridge-local-db.json");

function deterministicId(prefix: string, seed: string): string {
  const hash = crypto.createHash("sha256").update(`${prefix}:${seed}`).digest("hex");
  return `${hash.slice(0, 8)}-${hash.slice(8, 12)}-4${hash.slice(13, 16)}-a${hash.slice(17, 20)}-${hash.slice(20, 32)}`;
}

export function buildDemoSeedState(): LocalDatabaseState {
  const now = new Date();
  const daysAgo = (d: number) => new Date(now.getTime() - d * 86_400_000).toISOString();
  const daysAhead = (d: number) => new Date(now.getTime() + d * 86_400_000).toISOString();

  const schoolId = deterministicId("school", "horizon-demo-academy");
  const demoSchool: School = {
    id: schoolId,
    name: "Horizon Valley Public School (Demo)",
    code: "HVPS-DEMO",
    address: "14 Knowledge Park Road",
    city: "Bengaluru",
    state: "Karnataka",
    contactEmail: "admissions@horizonvalley.edu.example",
    principalName: "Dr. Kavita Ramanathan",
    dataRetentionDays: 1095,
    requireGuardianConsent: true,
    isDemo: true,
    isActive: true,
    createdAt: daysAgo(90),
  };

  // Classes 6 to 12
  const classConfigs: Array<{ grade: number; band: GradeBand }> = [
    { grade: 6, band: "6-8" },
    { grade: 7, band: "6-8" },
    { grade: 8, band: "6-8" },
    { grade: 9, band: "9-10" },
    { grade: 10, band: "9-10" },
    { grade: 11, band: "11-12" },
    { grade: 12, band: "11-12" },
  ];

  const classes: SchoolClass[] = classConfigs.map((c) => ({
    id: deterministicId("class", `grade-${c.grade}`),
    schoolId,
    gradeNumber: c.grade,
    name: `Class ${c.grade}`,
    gradeBand: c.band,
    academicYear: "2026-2027",
  }));

  const teacher1Id = deterministicId("user", "teacher1@skillbridge.demo");
  const teacher2Id = deterministicId("user", "teacher2@skillbridge.demo");
  const adminId = deterministicId("user", "admin@skillbridge.demo");

  const sections: Section[] = classes.map((cls, idx) => ({
    id: deterministicId("section", `sec-${cls.gradeNumber}-A`),
    schoolId,
    classId: cls.id,
    name: "Section A",
    teacherId: idx < 4 ? teacher1Id : teacher2Id,
  }));

  const demoPasswordHash = hashPassword("DemoPass@2026");

  const adminProfile: StoredUserRecord = {
    id: adminId,
    schoolId,
    role: "admin",
    fullName: "Dr. Ramesh Kulkarni",
    email: "admin@skillbridge.demo",
    admissionOrStaffId: "ADM-001",
    accommodationExtraMinutes: 0,
    guardianConsentStatus: "not_required",
    preferredTheme: "light",
    isActive: true,
    createdAt: daysAgo(90),
    passwordHash: demoPasswordHash,
  };

  const teacherProfiles: StoredUserRecord[] = [
    {
      id: teacher1Id,
      schoolId,
      role: "teacher",
      fullName: "Ms. Ananya Sharma",
      email: "teacher1@skillbridge.demo",
      admissionOrStaffId: "TCH-101",
      accommodationExtraMinutes: 0,
      guardianConsentStatus: "not_required",
      preferredTheme: "light",
      isActive: true,
      createdAt: daysAgo(85),
      passwordHash: demoPasswordHash,
    },
    {
      id: teacher2Id,
      schoolId,
      role: "teacher",
      fullName: "Mr. Siddharth Nair",
      email: "teacher2@skillbridge.demo",
      admissionOrStaffId: "TCH-102",
      accommodationExtraMinutes: 0,
      guardianConsentStatus: "not_required",
      preferredTheme: "light",
      isActive: true,
      createdAt: daysAgo(85),
      passwordHash: demoPasswordHash,
    },
  ];

  // 10 fictional students across Classes 6-12
  const studentSeeds: Array<{
    key: string;
    name: string;
    email: string;
    admId: string;
    classIdx: number;
    extraMins: number;
    consent: "verified" | "pending";
  }> = [
    { key: "stu1", name: "Aarav Menon", email: "aarav.menon@skillbridge.demo", admId: "STU-2026-001", classIdx: 3, extraMins: 0, consent: "verified" }, // Class 9 (9-10) - Primary Demo Student
    { key: "stu2", name: "Diya Patel", email: "diya.patel@skillbridge.demo", admId: "STU-2026-002", classIdx: 0, extraMins: 0, consent: "verified" }, // Class 6
    { key: "stu3", name: "Kabir Verma", email: "kabir.verma@skillbridge.demo", admId: "STU-2026-003", classIdx: 1, extraMins: 10, consent: "verified" }, // Class 7 (with accommodation)
    { key: "stu4", name: "Sneha Reddy", email: "sneha.reddy@skillbridge.demo", admId: "STU-2026-004", classIdx: 2, extraMins: 0, consent: "verified" }, // Class 8
    { key: "stu5", name: "Rohan Iyer", email: "rohan.iyer@skillbridge.demo", admId: "STU-2026-005", classIdx: 3, extraMins: 0, consent: "verified" }, // Class 9
    { key: "stu6", name: "Meera Krishnan", email: "meera.krishnan@skillbridge.demo", admId: "STU-2026-006", classIdx: 4, extraMins: 0, consent: "verified" }, // Class 10
    { key: "stu7", name: "Vikram Joshi", email: "vikram.joshi@skillbridge.demo", admId: "STU-2026-007", classIdx: 4, extraMins: 15, consent: "verified" }, // Class 10
    { key: "stu8", name: "Ishita Banerjee", email: "ishita.banerjee@skillbridge.demo", admId: "STU-2026-008", classIdx: 5, extraMins: 0, consent: "verified" }, // Class 11
    { key: "stu9", name: "Aditya Deshmukh", email: "aditya.deshmukh@skillbridge.demo", admId: "STU-2026-009", classIdx: 6, extraMins: 0, consent: "verified" }, // Class 12
    { key: "stu10", name: "Zoya Khan", email: "zoya.khan@skillbridge.demo", admId: "STU-2026-010", classIdx: 6, extraMins: 0, consent: "pending" }, // Class 12
  ];

  const studentProfiles: StoredUserRecord[] = studentSeeds.map((s) => {
    const cls = classes[s.classIdx];
    const sec = sections[s.classIdx];
    return {
      id: deterministicId("user", s.email),
      schoolId,
      role: "student",
      fullName: s.name,
      email: s.email,
      admissionOrStaffId: s.admId,
      classId: cls.id,
      sectionId: sec.id,
      gradeBand: cls.gradeBand,
      accommodationExtraMinutes: s.extraMins,
      guardianConsentStatus: s.consent,
      guardianContactMasked: "p***@guardian.example",
      guardianConsentAt: s.consent === "verified" ? daysAgo(60) : null,
      preferredTheme: "light",
      isActive: true,
      createdAt: daysAgo(60),
      passwordHash: demoPasswordHash,
    };
  });

  const profiles = [adminProfile, ...teacherProfiles, ...studentProfiles];

  // Main Course: Career Development Skills
  const courseId = deterministicId("course", "career-development-skills");
  const course: Course = {
    id: courseId,
    schoolId,
    code: "CDS-101",
    title: "Career Development Skills",
    subtitle: "Communication, Reasoning, Leadership & Career Readiness for Classes 6–12",
    description:
      "A structured 15-module program designed to build confident communication, critical reasoning, collaborative leadership, ethical AI literacy, and career readiness tailored for middle and senior school students.",
    passingPercentage: 60,
    certificateMinCompletion: 80,
    isPublished: true,
  };

  const enrollments = studentProfiles.map((stu) => ({
    id: deterministicId("enrollment", `${courseId}-${stu.id}`),
    schoolId,
    courseId,
    studentId: stu.id,
    sectionId: stu.sectionId,
    status: "active" as const,
    enrolledAt: daysAgo(55),
    completedAt: null,
  }));

  // Build 15 modules, 30 lessons, study materials, assessments, questions, and assignments
  const modules: CourseModule[] = [];
  const lessons: Lesson[] = [];
  const assessments: Assessment[] = [];
  const questions: Question[] = [];
  const questionOptions: QuestionOption[] = [];
  const assignments: Assignment[] = [];
  const studyMaterials: LocalDatabaseState["studyMaterials"] = [];

  for (const bp of CDS_MODULES_BLUEPRINT) {
    const moduleId = deterministicId("module", `mod-${bp.orderIndex}`);
    modules.push({
      id: moduleId,
      schoolId,
      courseId,
      orderIndex: bp.orderIndex,
      title: bp.title,
      summary: bp.summary,
      learningObjectives: bp.learningObjectives,
      realLifeExamples: bp.realLifeExamples,
      practicalActivities: bp.practicalActivities,
      studyNotes: bp.studyNotes,
      practiceQuestions: bp.practiceQuestions,
      estimatedMinutes: bp.estimatedMinutes,
      isPublished: true,
    });

    for (const l of bp.lessons) {
      const lessonId = deterministicId("lesson", `mod-${bp.orderIndex}-l-${l.orderIndex}`);
      lessons.push({
        id: lessonId,
        schoolId,
        moduleId,
        orderIndex: l.orderIndex,
        title: l.title,
        content6_8: l.content6_8,
        content9_10: l.content9_10,
        content11_12: l.content11_12,
        videoUrl: l.videoUrl || null,
        attachmentUrl: `/api/materials/${lessonId}`,
        attachmentName: l.attachmentName,
        durationMinutes: l.durationMinutes,
        isPublished: true,
      });

      studyMaterials.push({
        id: lessonId,
        schoolId,
        moduleId,
        title: `${bp.title} — ${l.title} Study Notes`,
        fileName: l.attachmentName,
        mimeType: "text/plain",
        contentText: `SkillBridge LMS Study Notes\nModule ${bp.orderIndex}: ${bp.title}\nLesson: ${l.title}\n\nLearning Objectives:\n${bp.learningObjectives.map((o) => `- ${o}`).join("\n")}\n\nClass 6-8 Summary:\n${bp.studyNotes["6-8"]}\n\nClass 9-10 Summary:\n${bp.studyNotes["9-10"]}\n\nClass 11-12 Summary:\n${bp.studyNotes["11-12"]}\n`,
        uploadedBy: teacher1Id,
        createdAt: daysAgo(50),
      });
    }

    // Create interactive quiz/assessment for key modules + Final Assessment
    if ([1, 2, 5, 8, 11, 15].includes(bp.orderIndex)) {
      const isFinal = bp.orderIndex === 15;
      const assessmentId = deterministicId("assessment", `mod-${bp.orderIndex}`);
      const qDefs = buildModuleQuestions(bp.orderIndex, bp.title);
      const totalMarks = qDefs.reduce((acc, q) => acc + q.marks, 0);

      assessments.push({
        id: assessmentId,
        schoolId,
        courseId,
        moduleId,
        title: isFinal
          ? "Career Development Skills — Final Assessment"
          : `Module ${bp.orderIndex} Check: ${bp.title}`,
        description: isFinal
          ? "Comprehensive evaluation covering communication, reasoning, digital literacy, teamwork, and career readiness."
          : `Interactive skill check for ${bp.title} with instant objective feedback and teacher-reviewed reflection.`,
        targetGradeBand: null,
        durationMinutes: isFinal ? 35 : 15,
        maxAttempts: isFinal ? 2 : 3,
        passingMarks: Math.ceil(totalMarks * 0.6),
        totalMarks,
        randomizeQuestions: true,
        isFinalExam: isFinal,
        isPublished: true,
        availableFrom: daysAgo(30),
        availableUntil: daysAhead(90),
      });

      qDefs.forEach((qd, idx) => {
        const qId = deterministicId("question", `mod-${bp.orderIndex}-q-${idx + 1}`);
        questions.push({
          id: qId,
          schoolId,
          assessmentId,
          questionType: qd.type,
          prompt: qd.prompt,
          correctAnswerText: qd.correctText ?? null,
          explanation: qd.explanation,
          marks: qd.marks,
          orderIndex: idx + 1,
          isInBank: true,
        });

        if (qd.options) {
          qd.options.forEach((opt, optIdx) => {
            questionOptions.push({
              id: deterministicId("option", `${qId}-opt-${optIdx + 1}`),
              schoolId,
              questionId: qId,
              optionText: opt.text,
              isCorrect: opt.isCorrect,
              orderIndex: optIdx + 1,
            });
          });
        }
      });
    }

    // Create practical assignment for modules 1, 2, 3, 6, 9, 12, 14, 15
    if ([1, 2, 3, 6, 9, 12, 14, 15].includes(bp.orderIndex)) {
      const assignmentId = deterministicId("assignment", `mod-${bp.orderIndex}`);
      assignments.push({
        id: assignmentId,
        schoolId,
        courseId,
        moduleId,
        title: `Practical Activity: ${bp.title}`,
        instructions: `Apply what you learned in Module ${bp.orderIndex} (${bp.title}).\n\nTask:\n${bp.practicalActivities["9-10"]}\n\nSubmit a clear written response (or attach your worksheet) explaining your steps and what you learned.`,
        rubric: "Clarity (8 marks), Practical Application (7 marks), Reflection Quality (5 marks)",
        targetGradeBand: null,
        maxMarks: 20,
        dueDate: daysAhead(bp.orderIndex <= 3 ? 5 : 21),
        isPublished: true,
      });
    }
  }

  // Seed realistic progress, attempts, submissions, grades, and achievements for Aarav (stu1) and classmates
  const aaravId = studentProfiles[0].id;
  const diyaId = studentProfiles[1].id;
  const rohanId = studentProfiles[4].id;
  const adityaId = studentProfiles[8].id;

  const lessonProgress: LessonProgress[] = [];
  // Aarav completed Modules 1-4 (8 lessons) + 1 lesson of Module 5
  const completedLessonsCountForAarav = 9;
  lessons.slice(0, completedLessonsCountForAarav).forEach((l, idx) => {
    lessonProgress.push({
      id: deterministicId("lp", `${aaravId}-${l.id}`),
      schoolId,
      studentId: aaravId,
      moduleId: l.moduleId,
      lessonId: l.id,
      isCompleted: true,
      timeSpentSeconds: 900 + idx * 120,
      completedAt: daysAgo(12 - Math.min(idx, 10)),
      lastAccessedAt: daysAgo(12 - Math.min(idx, 10)),
    });
  });

  // Aditya (Class 12) completed all 30 lessons so we can also verify certificate readiness!
  lessons.forEach((l, idx) => {
    lessonProgress.push({
      id: deterministicId("lp", `${adityaId}-${l.id}`),
      schoolId,
      studentId: adityaId,
      moduleId: l.moduleId,
      lessonId: l.id,
      isCompleted: true,
      timeSpentSeconds: 1100,
      completedAt: daysAgo(Math.max(1, 20 - Math.floor(idx / 2))),
      lastAccessedAt: daysAgo(Math.max(1, 20 - Math.floor(idx / 2))),
    });
  });

  // Diya and Rohan partial progress
  lessons.slice(0, 4).forEach((l) => {
    lessonProgress.push({
      id: deterministicId("lp", `${diyaId}-${l.id}`),
      schoolId,
      studentId: diyaId,
      moduleId: l.moduleId,
      lessonId: l.id,
      isCompleted: true,
      timeSpentSeconds: 840,
      completedAt: daysAgo(4),
      lastAccessedAt: daysAgo(4),
    });
  });

  // Seed graded assessment attempt for Aarav on Module 1 & Module 2
  const mod1Assessment = assessments[0];
  const mod1Questions = questions.filter((q) => q.assessmentId === mod1Assessment.id);
  const aaravAttempt1Id = deterministicId("attempt", `${aaravId}-${mod1Assessment.id}-1`);

  const attempts: AssessmentAttempt[] = [
    {
      id: aaravAttempt1Id,
      schoolId,
      assessmentId: mod1Assessment.id,
      studentId: aaravId,
      attemptNumber: 1,
      questionOrder: mod1Questions.map((q) => q.id),
      status: "graded",
      startedAt: daysAgo(8),
      expiresAt: daysAgo(8),
      submittedAt: daysAgo(8),
      objectiveScore: 8,
      descriptiveScore: 4,
      totalScore: 12,
      maxScore: mod1Assessment.totalMarks,
      percentage: Math.round((12 / mod1Assessment.totalMarks) * 100),
      passed: true,
      teacherFeedback: "Confident and well-structured Present–Past–Future pitch, Aarav!",
      gradedBy: teacher1Id,
      gradedAt: daysAgo(7),
    },
  ];

  // Seed a submitted-pending-grading attempt for Rohan on Module 1 so Teacher Dashboard has live grading work!
  const rohanAttemptId = deterministicId("attempt", `${rohanId}-${mod1Assessment.id}-1`);
  attempts.push({
    id: rohanAttemptId,
    schoolId,
    assessmentId: mod1Assessment.id,
    studentId: rohanId,
    attemptNumber: 1,
    questionOrder: mod1Questions.map((q) => q.id),
    status: "submitted",
    startedAt: daysAgo(2),
    expiresAt: daysAgo(2),
    submittedAt: daysAgo(2),
    objectiveScore: 6,
    descriptiveScore: 0,
    totalScore: 6,
    maxScore: mod1Assessment.totalMarks,
    percentage: Math.round((6 / mod1Assessment.totalMarks) * 100),
    passed: false,
    teacherFeedback: null,
    gradedBy: null,
    gradedAt: null,
  });

  const studentAnswers: StudentAnswer[] = mod1Questions.map((q) => {
    const correctOpt = questionOptions.find((o) => o.questionId === q.id && o.isCorrect);
    return {
      id: deterministicId("ans", `${rohanAttemptId}-${q.id}`),
      schoolId,
      attemptId: rohanAttemptId,
      questionId: q.id,
      selectedOptionId: correctOpt?.id ?? null,
      answerText:
        q.questionType === "descriptive"
          ? "Hello everyone, I am Rohan from Class 9A. Last semester I built a solar buzzer kit, and I hope to join the robotics team."
          : q.correctAnswerText ?? null,
      isCorrect: q.questionType === "descriptive" ? null : true,
      marksAwarded: q.questionType === "descriptive" ? 0 : q.marks,
      savedAt: daysAgo(2),
    };
  });

  // Seed assignments & submissions
  const mod1Assignment = assignments[0];
  const mod2Assignment = assignments[1];
  const submissions: Submission[] = [
    {
      id: deterministicId("sub", `${aaravId}-${mod1Assignment.id}`),
      schoolId,
      assignmentId: mod1Assignment.id,
      studentId: aaravId,
      submissionText:
        "Good morning everyone! I am Aarav Menon from Class 9A. I enjoy debating and building small web tools. Last year I coordinated our school science exhibition desk, and this year I aim to improve my public speaking clarity.",
      attachmentName: null,
      attachmentUrl: null,
      status: "graded",
      submittedAt: daysAgo(9),
      score: 18,
      teacherFeedback: "Excellent PPF structure and clear personal voice. Keep practicing steady pacing!",
      gradedBy: teacher1Id,
      gradedAt: daysAgo(8),
    },
    {
      id: deterministicId("sub", `${aaravId}-${mod2Assignment.id}`),
      schoolId,
      assignmentId: mod2Assignment.id,
      studentId: aaravId,
      submissionText:
        "Subject: Request for Science Lab Reference Guide - Class 9A\n\nDear Ms. Sharma,\nCould you please share the safety checklist for Friday's communication lab activity? Thank you for your guidance.\n\nWarm regards,\nAarav Menon (STU-2026-001)",
      attachmentName: null,
      attachmentUrl: null,
      status: "submitted",
      submittedAt: daysAgo(1),
      score: null,
      teacherFeedback: null,
      gradedBy: null,
      gradedAt: null,
    },
    {
      id: deterministicId("sub", `${diyaId}-${mod1Assignment.id}`),
      schoolId,
      assignmentId: mod1Assignment.id,
      studentId: diyaId,
      submissionText:
        "Hi! I am Diya Patel from Class 6A. I love painting and reading mystery stories, and I want to make new friends in the art club.",
      status: "submitted",
      submittedAt: daysAgo(1),
      score: null,
      teacherFeedback: null,
      gradedBy: null,
      gradedAt: null,
    },
  ];

  const grades: GradeEntry[] = [
    {
      id: deterministicId("grade", `${aaravId}-${mod1Assessment.id}`),
      schoolId,
      studentId: aaravId,
      courseId,
      moduleId: mod1Assessment.moduleId,
      sourceType: "assessment",
      sourceId: mod1Assessment.id,
      title: mod1Assessment.title,
      score: 12,
      maxScore: mod1Assessment.totalMarks,
      percentage: Math.round((12 / mod1Assessment.totalMarks) * 100),
      feedback: "Confident and well-structured Present–Past–Future pitch, Aarav!",
      gradedBy: teacher1Id,
      gradedAt: daysAgo(7),
    },
    {
      id: deterministicId("grade", `${aaravId}-${mod1Assignment.id}`),
      schoolId,
      studentId: aaravId,
      courseId,
      moduleId: mod1Assignment.moduleId,
      sourceType: "assignment",
      sourceId: mod1Assignment.id,
      title: mod1Assignment.title,
      score: 18,
      maxScore: 20,
      percentage: 90,
      feedback: "Excellent PPF structure and clear personal voice. Keep practicing steady pacing!",
      gradedBy: teacher1Id,
      gradedAt: daysAgo(8),
    },
  ];

  const announcements: Announcement[] = [
    {
      id: deterministicId("ann", "welcome-cds"),
      schoolId,
      title: "Welcome to Career Development Skills (2026–2027)",
      body: "All students from Classes 6 to 12 are enrolled in Career Development Skills. Complete two modules each week and check your grade-band study notes inside every lesson.",
      audienceRole: null,
      sectionId: null,
      isPinned: true,
      publishedBy: adminId,
      publishedAt: daysAgo(10),
    },
    {
      id: deterministicId("ann", "gd-workshop"),
      schoolId,
      title: "Live Group Discussion Practice Workshop — Friday 2:30 PM",
      body: "Classes 9 and 10 will hold a collaborative Group Discussion practice session in Activity Hall B. Review Module 6 (Group Discussion) before attending.",
      audienceRole: "student",
      sectionId: null,
      isPinned: false,
      publishedBy: teacher1Id,
      publishedAt: daysAgo(3),
    },
    {
      id: deterministicId("ann", "grading-reminder"),
      schoolId,
      title: "Educator Note: Descriptive Rubrics Updated",
      body: "Teachers can now evaluate descriptive assessment responses directly from the Teacher Dashboard Evaluation Queue.",
      audienceRole: "teacher",
      sectionId: null,
      isPinned: false,
      publishedBy: adminId,
      publishedAt: daysAgo(2),
    },
  ];

  // Issue 1 verified sample certificate for Aditya (Class 12) who finished all modules
  const certificates: Certificate[] = [
    {
      id: deterministicId("cert", `${adityaId}-${courseId}`),
      schoolId,
      studentId: adityaId,
      courseId,
      certificateCode: "SB-HVPS-2026-0009",
      studentNameSnapshot: "Aditya Deshmukh",
      schoolNameSnapshot: demoSchool.name,
      courseTitleSnapshot: course.title,
      completionPercentage: 100,
      issuedAt: daysAgo(1),
      revokedAt: null,
    },
  ];

  const achievements: Achievement[] = [
    {
      id: deterministicId("ach", "first-step"),
      schoolId: null,
      code: "FIRST_MODULE",
      title: "First Step Builder",
      description: "Completed your first Career Development Skills module.",
      badgeIcon: "sparkles",
      milestoneType: "module_count",
      threshold: 1,
    },
    {
      id: deterministicId("ach", "communicator"),
      schoolId: null,
      code: "THREE_MODULES",
      title: "Confident Communicator",
      description: "Completed 3 learning modules with steady progress.",
      badgeIcon: "award",
      milestoneType: "module_count",
      threshold: 3,
    },
    {
      id: deterministicId("ach", "halfway"),
      schoolId: null,
      code: "EIGHT_MODULES",
      title: "Skill Pathfinder",
      description: "Reached the halfway milestone of 8 completed modules.",
      badgeIcon: "compass",
      milestoneType: "module_count",
      threshold: 8,
    },
    {
      id: deterministicId("ach", "assessment-ace"),
      schoolId: null,
      code: "ASSESSMENT_PASS",
      title: "Reflective Thinker",
      description: "Passed a Career Development Skills assessment.",
      badgeIcon: "check-circle",
      milestoneType: "assessment_pass",
      threshold: 1,
    },
    {
      id: deterministicId("ach", "course-grad"),
      schoolId: null,
      code: "COURSE_COMPLETE",
      title: "Career Ready Graduate",
      description: "Completed the Career Development Skills program.",
      badgeIcon: "graduation-cap",
      milestoneType: "course_complete",
      threshold: 1,
    },
  ];

  const studentAchievements: StudentAchievement[] = [
    {
      id: deterministicId("sa", `${aaravId}-first`),
      schoolId,
      studentId: aaravId,
      achievementId: achievements[0].id,
      unlockedAt: daysAgo(9),
    },
    {
      id: deterministicId("sa", `${aaravId}-three`),
      schoolId,
      studentId: aaravId,
      achievementId: achievements[1].id,
      unlockedAt: daysAgo(6),
    },
    {
      id: deterministicId("sa", `${aaravId}-assess`),
      schoolId,
      studentId: aaravId,
      achievementId: achievements[3].id,
      unlockedAt: daysAgo(7),
    },
  ];

  const auditLogs: AuditLog[] = [
    {
      id: deterministicId("audit", "init-demo"),
      schoolId,
      actorId: adminId,
      actorRole: "admin",
      action: "SEED_DEMO_ENVIRONMENT",
      entityType: "school",
      entityId: schoolId,
      metadata: { message: "Initialized Horizon Valley Public School demo environment" },
      createdAt: daysAgo(10),
    },
  ];

  return {
    schools: [demoSchool],
    classes,
    sections,
    profiles,
    courses: [course],
    enrollments,
    modules,
    lessons,
    lessonProgress,
    assessments,
    questions,
    questionOptions,
    attempts,
    studentAnswers,
    assignments,
    submissions,
    grades,
    announcements,
    certificates,
    achievements,
    studentAchievements,
    auditLogs,
    studyMaterials,
  };
}

function buildModuleQuestions(
  moduleOrder: number,
  moduleTitle: string
): Array<{
  type: "mcq" | "true_false" | "fill_blank" | "short_answer" | "descriptive";
  prompt: string;
  correctText?: string;
  explanation: string;
  marks: number;
  options?: Array<{ text: string; isCorrect: boolean }>;
}> {
  if (moduleOrder === 1) {
    return [
      {
        type: "mcq",
        prompt: "Which order best represents the PPF self-introduction framework?",
        explanation: "PPF stands for Present (who you are now), Past (relevant experiences), and Future (what you aim to contribute).",
        marks: 2,
        options: [
          { text: "Present – Past – Future", isCorrect: true },
          { text: "Personal – Private – Family", isCorrect: false },
          { text: "Past – Problem – Finish", isCorrect: false },
          { text: "Plan – Pause – Forget", isCorrect: false },
        ],
      },
      {
        type: "true_false",
        prompt: "A strong self-introduction should include your personal home address and phone number so people remember you.",
        correctText: "false",
        explanation: "Student safety comes first: never share private home contact details in classroom or stage introductions.",
        marks: 2,
        options: [
          { text: "True", isCorrect: false },
          { text: "False", isCorrect: true },
        ],
      },
      {
        type: "fill_blank",
        prompt: "Replacing filler words like 'um' with a brief silent _____ makes your introduction sound calm and confident.",
        correctText: "pause",
        explanation: "A short silent pause helps listeners absorb your point and keeps your pacing steady.",
        marks: 2,
      },
      {
        type: "short_answer",
        prompt: "Name two non-verbal cues that build trust during a self-introduction.",
        correctText: "eye contact posture",
        explanation: "Steady eye contact, upright open posture, and a warm smile help establish immediate rapport.",
        marks: 2,
      },
      {
        type: "descriptive",
        prompt: "Write a 3-sentence Present–Past–Future self-introduction tailored for a school club or project team.",
        explanation: "Teachers evaluate clarity, relevance, and authentic tone.",
        marks: 5,
      },
    ];
  }

  if (moduleOrder === 2) {
    return [
      {
        type: "mcq",
        prompt: "Which of the following is NOT one of the 7 Cs of effective communication?",
        explanation: "The 7 Cs are Clear, Concise, Concrete, Correct, Coherent, Complete, and Courteous.",
        marks: 2,
        options: [
          { text: "Courteous", isCorrect: false },
          { text: "Complicated", isCorrect: true },
          { text: "Concise", isCorrect: false },
          { text: "Coherent", isCorrect: false },
        ],
      },
      {
        type: "true_false",
        prompt: "Active listening includes paraphrasing the speaker's main point to confirm understanding.",
        correctText: "true",
        explanation: "Paraphrasing verifies accuracy and shows genuine respect for the speaker.",
        marks: 2,
        options: [
          { text: "True", isCorrect: true },
          { text: "False", isCorrect: false },
        ],
      },
      {
        type: "fill_blank",
        prompt: "Every formal academic email should start with a specific _____ line summarizing the topic.",
        correctText: "subject",
        explanation: "A descriptive subject line helps teachers and teammates prioritize and respond faster.",
        marks: 2,
      },
      {
        type: "descriptive",
        prompt: "Rewrite this message politely: 'send notes today need for test'. Include a subject line and sign-off.",
        explanation: "Graded by your teacher on courtesy, completeness, and structure.",
        marks: 4,
      },
    ];
  }

  if (moduleOrder === 15) {
    return [
      {
        type: "mcq",
        prompt: "Which quadrant of the Eisenhower Matrix focuses on planned exam study and long-term skill growth?",
        explanation: "Quadrant 2 (Important, Not Urgent) prevents last-minute crises and builds deep mastery.",
        marks: 3,
        options: [
          { text: "Quadrant 1: Urgent & Important", isCorrect: false },
          { text: "Quadrant 2: Important & Not Urgent", isCorrect: true },
          { text: "Quadrant 3: Urgent & Not Important", isCorrect: false },
          { text: "Quadrant 4: Neither Urgent nor Important", isCorrect: false },
        ],
      },
      {
        type: "mcq",
        prompt: "In the STAR interview framework, which component should receive the deepest explanation?",
        explanation: "Interviewers want to understand your specific Actions and initiative.",
        marks: 3,
        options: [
          { text: "Situation", isCorrect: false },
          { text: "Task", isCorrect: false },
          { text: "Action", isCorrect: true },
          { text: "Result", isCorrect: false },
        ],
      },
      {
        type: "true_false",
        prompt: "Using an AI tool responsibly means checking facts independently and never pasting private personal data into public prompts.",
        correctText: "true",
        explanation: "Ethical AI awareness pairs verification against hallucinations with strict privacy hygiene.",
        marks: 2,
        options: [
          { text: "True", isCorrect: true },
          { text: "False", isCorrect: false },
        ],
      },
      {
        type: "fill_blank",
        prompt: "In the SMART goal framework, the 'M' stands for _____.",
        correctText: "measurable",
        explanation: "Measurable goals let you track concrete progress rather than guessing.",
        marks: 2,
      },
      {
        type: "short_answer",
        prompt: "What does CEI stand for when building a debate argument?",
        correctText: "claim evidence impact",
        explanation: "Claim (point), Evidence (proof), and Impact (why it matters).",
        marks: 3,
      },
      {
        type: "descriptive",
        prompt: "Reflect on two Career Development Skills from this course that you plan to apply in the upcoming academic year and explain how.",
        explanation: "Evaluated by your teacher on clarity, practical planning, and self-reflection.",
        marks: 7,
      },
    ];
  }

  // Generic tailored questions for modules 5, 8, 11
  return [
    {
      type: "mcq",
      prompt: `What is the primary goal of practicing ${moduleTitle} in school?`,
      explanation: `${moduleTitle} builds transferable academic, interpersonal, and career-readiness habits.`,
      marks: 3,
      options: [
        { text: "Developing structured real-world thinking and collaboration skills", isCorrect: true },
        { text: "Memorizing definitions only for one exam day", isCorrect: false },
        { text: "Working completely alone without feedback", isCorrect: false },
        { text: "Avoiding challenging group tasks", isCorrect: false },
      ],
    },
    {
      type: "true_false",
      prompt: `Self-reflection and peer feedback accelerate growth in ${moduleTitle}.`,
      correctText: "true",
      explanation: "Constructive reflection turns daily school activities into lasting skill habits.",
      marks: 2,
      options: [
        { text: "True", isCorrect: true },
        { text: "False", isCorrect: false },
      ],
    },
    {
      type: "descriptive",
      prompt: `Describe one real-life school situation where you can apply ${moduleTitle} this week.`,
      explanation: "Graded by your teacher for practical relevance and clarity.",
      marks: 5,
    },
  ];
}

declare global {
  // eslint-disable-next-line no-var
  var __skillbridgeLocalDb: LocalDatabaseState | undefined;
}

export function readLocalDb(): LocalDatabaseState {
  if (globalThis.__skillbridgeLocalDb) {
    return globalThis.__skillbridgeLocalDb;
  }

  if (fs.existsSync(DB_FILE_PATH)) {
    try {
      const raw = fs.readFileSync(DB_FILE_PATH, "utf8");
      const parsed = JSON.parse(raw) as LocalDatabaseState;
      globalThis.__skillbridgeLocalDb = parsed;
      return parsed;
    } catch {
      // Corrupt or incomplete file: re-seed cleanly
    }
  }

  const seeded = buildDemoSeedState();
  writeLocalDb(seeded);
  return seeded;
}

export function writeLocalDb(state: LocalDatabaseState): void {
  globalThis.__skillbridgeLocalDb = state;
  try {
    fs.writeFileSync(DB_FILE_PATH, JSON.stringify(state, null, 2), "utf8");
  } catch {
    // Read-only filesystem fallback (e.g. serverless edge): in-memory cache still works
  }
}

export function resetLocalDb(): LocalDatabaseState {
  const seeded = buildDemoSeedState();
  writeLocalDb(seeded);
  return seeded;
}
