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

type Row = Record<string, any>;

export const mapSchool = (r: Row): School => ({
  id: r.id,
  name: r.name,
  code: r.code,
  address: r.address ?? null,
  city: r.city ?? null,
  state: r.state ?? null,
  contactEmail: r.contact_email ?? null,
  principalName: r.principal_name ?? null,
  dataRetentionDays: r.data_retention_days ?? 1095,
  requireGuardianConsent: Boolean(r.require_guardian_consent ?? true),
  isDemo: Boolean(r.is_demo),
  isActive: Boolean(r.is_active ?? true),
  createdAt: r.created_at,
});

export const mapClass = (r: Row): SchoolClass => ({
  id: r.id,
  schoolId: r.school_id,
  gradeNumber: r.grade_number,
  name: r.name,
  gradeBand: r.grade_band,
  academicYear: r.academic_year,
});

export const mapSection = (r: Row): Section => ({
  id: r.id,
  schoolId: r.school_id,
  classId: r.class_id,
  name: r.name,
  teacherId: r.teacher_id ?? null,
});

export const mapProfile = (r: Row): UserProfile => ({
  id: r.id,
  schoolId: r.school_id,
  role: r.role,
  fullName: r.full_name,
  email: r.email,
  admissionOrStaffId: r.admission_or_staff_id,
  classId: r.class_id ?? null,
  sectionId: r.section_id ?? null,
  gradeBand: r.grade_band ?? null,
  accommodationExtraMinutes: r.accommodation_extra_minutes ?? 0,
  guardianConsentStatus: r.guardian_consent_status ?? "pending",
  guardianContactMasked: r.guardian_contact_masked ?? null,
  guardianConsentAt: r.guardian_consent_at ?? null,
  preferredTheme: r.preferred_theme ?? "light",
  isActive: Boolean(r.is_active ?? true),
  deletionRequestedAt: r.deletion_requested_at ?? null,
  createdAt: r.created_at,
});

export const mapCourse = (r: Row): Course => ({
  id: r.id,
  schoolId: r.school_id,
  code: r.code,
  title: r.title,
  subtitle: r.subtitle ?? null,
  description: r.description,
  passingPercentage: Number(r.passing_percentage ?? 60),
  certificateMinCompletion: Number(r.certificate_min_completion ?? 80),
  isPublished: Boolean(r.is_published ?? true),
});

export const mapModule = (r: Row): CourseModule => ({
  id: r.id,
  schoolId: r.school_id,
  courseId: r.course_id,
  orderIndex: r.order_index,
  title: r.title,
  summary: r.summary,
  learningObjectives: r.learning_objectives ?? [],
  realLifeExamples: r.real_life_examples ?? { "6-8": "", "9-10": "", "11-12": "" },
  practicalActivities: r.practical_activities ?? { "6-8": "", "9-10": "", "11-12": "" },
  studyNotes: r.study_notes ?? { "6-8": "", "9-10": "", "11-12": "" },
  practiceQuestions: r.practice_questions ?? [],
  estimatedMinutes: r.estimated_minutes ?? 45,
  isPublished: Boolean(r.is_published ?? true),
});

export const mapLesson = (r: Row): Lesson => ({
  id: r.id,
  schoolId: r.school_id,
  moduleId: r.module_id,
  orderIndex: r.order_index,
  title: r.title,
  content6_8: r.content_6_8,
  content9_10: r.content_9_10,
  content11_12: r.content_11_12,
  videoUrl: r.video_url ?? null,
  attachmentUrl: r.attachment_url ?? null,
  attachmentName: r.attachment_name ?? null,
  durationMinutes: r.duration_minutes ?? 15,
  isPublished: Boolean(r.is_published ?? true),
});

export const mapLessonProgress = (r: Row): LessonProgress => ({
  id: r.id,
  schoolId: r.school_id,
  studentId: r.student_id,
  moduleId: r.module_id,
  lessonId: r.lesson_id,
  isCompleted: Boolean(r.is_completed),
  timeSpentSeconds: r.time_spent_seconds ?? 0,
  completedAt: r.completed_at ?? null,
  lastAccessedAt: r.last_accessed_at,
});

export const mapAssessment = (r: Row): Assessment => ({
  id: r.id,
  schoolId: r.school_id,
  courseId: r.course_id,
  moduleId: r.module_id ?? null,
  title: r.title,
  description: r.description ?? null,
  targetGradeBand: r.target_grade_band ?? null,
  durationMinutes: r.duration_minutes ?? 20,
  maxAttempts: r.max_attempts ?? 3,
  passingMarks: Number(r.passing_marks ?? 60),
  totalMarks: Number(r.total_marks ?? 100),
  randomizeQuestions: Boolean(r.randomize_questions ?? true),
  isFinalExam: Boolean(r.is_final_exam),
  isPublished: Boolean(r.is_published ?? true),
  availableFrom: r.available_from ?? null,
  availableUntil: r.available_until ?? null,
});

export const mapQuestion = (r: Row): Question => ({
  id: r.id,
  schoolId: r.school_id,
  assessmentId: r.assessment_id,
  questionType: r.question_type,
  prompt: r.prompt,
  correctAnswerText: r.correct_answer_text ?? null,
  explanation: r.explanation ?? null,
  marks: Number(r.marks ?? 1),
  orderIndex: r.order_index ?? 1,
  isInBank: Boolean(r.is_in_bank ?? true),
});

export const mapQuestionOption = (r: Row): QuestionOption => ({
  id: r.id,
  schoolId: r.school_id,
  questionId: r.question_id,
  optionText: r.option_text,
  isCorrect: Boolean(r.is_correct),
  orderIndex: r.order_index ?? 1,
});

export const mapAttempt = (r: Row): AssessmentAttempt => ({
  id: r.id,
  schoolId: r.school_id,
  assessmentId: r.assessment_id,
  studentId: r.student_id,
  attemptNumber: r.attempt_number,
  questionOrder: r.question_order ?? [],
  status: r.status,
  startedAt: r.started_at,
  expiresAt: r.expires_at,
  submittedAt: r.submitted_at ?? null,
  objectiveScore: Number(r.objective_score ?? 0),
  descriptiveScore: Number(r.descriptive_score ?? 0),
  totalScore: Number(r.total_score ?? 0),
  maxScore: Number(r.max_score ?? 0),
  percentage: Number(r.percentage ?? 0),
  passed: Boolean(r.passed),
  teacherFeedback: r.teacher_feedback ?? null,
  gradedBy: r.graded_by ?? null,
  gradedAt: r.graded_at ?? null,
});

export const mapStudentAnswer = (r: Row): StudentAnswer => ({
  id: r.id,
  schoolId: r.school_id,
  attemptId: r.attempt_id,
  questionId: r.question_id,
  selectedOptionId: r.selected_option_id ?? null,
  answerText: r.answer_text ?? null,
  isCorrect: r.is_correct ?? null,
  marksAwarded: Number(r.marks_awarded ?? 0),
  teacherComment: r.teacher_comment ?? null,
  savedAt: r.saved_at,
});

export const mapAssignment = (r: Row): Assignment => ({
  id: r.id,
  schoolId: r.school_id,
  courseId: r.course_id,
  moduleId: r.module_id ?? null,
  title: r.title,
  instructions: r.instructions,
  rubric: r.rubric ?? null,
  targetGradeBand: r.target_grade_band ?? null,
  maxMarks: Number(r.max_marks ?? 20),
  dueDate: r.due_date ?? null,
  isPublished: Boolean(r.is_published ?? true),
});

export const mapSubmission = (r: Row): Submission => ({
  id: r.id,
  schoolId: r.school_id,
  assignmentId: r.assignment_id,
  studentId: r.student_id,
  submissionText: r.submission_text ?? null,
  attachmentUrl: r.attachment_url ?? null,
  attachmentName: r.attachment_name ?? null,
  status: r.status,
  submittedAt: r.submitted_at,
  score: r.score !== null && r.score !== undefined ? Number(r.score) : null,
  teacherFeedback: r.teacher_feedback ?? null,
  gradedBy: r.graded_by ?? null,
  gradedAt: r.graded_at ?? null,
});

export const mapGrade = (r: Row): GradeEntry => ({
  id: r.id,
  schoolId: r.school_id,
  studentId: r.student_id,
  courseId: r.course_id,
  moduleId: r.module_id ?? null,
  sourceType: r.source_type,
  sourceId: r.source_id,
  title: r.title,
  score: Number(r.score ?? 0),
  maxScore: Number(r.max_score ?? 0),
  percentage: Number(r.percentage ?? 0),
  feedback: r.feedback ?? null,
  gradedBy: r.graded_by ?? null,
  gradedAt: r.graded_at,
});

export const mapAnnouncement = (r: Row): Announcement => ({
  id: r.id,
  schoolId: r.school_id,
  title: r.title,
  body: r.body,
  audienceRole: r.audience_role ?? null,
  sectionId: r.section_id ?? null,
  isPinned: Boolean(r.is_pinned),
  publishedBy: r.published_by ?? null,
  publishedAt: r.published_at,
});

export const mapCertificate = (r: Row): Certificate => ({
  id: r.id,
  schoolId: r.school_id,
  studentId: r.student_id,
  courseId: r.course_id,
  certificateCode: r.certificate_code,
  studentNameSnapshot: r.student_name_snapshot,
  schoolNameSnapshot: r.school_name_snapshot,
  courseTitleSnapshot: r.course_title_snapshot,
  completionPercentage: Number(r.completion_percentage ?? 100),
  issuedAt: r.issued_at,
  revokedAt: r.revoked_at ?? null,
});

export const mapAchievement = (r: Row): Achievement => ({
  id: r.id,
  schoolId: r.school_id ?? null,
  code: r.code,
  title: r.title,
  description: r.description,
  badgeIcon: r.badge_icon ?? "award",
  milestoneType: r.milestone_type,
  threshold: r.threshold,
});

export const mapStudentAchievement = (r: Row): StudentAchievement => ({
  id: r.id,
  schoolId: r.school_id,
  studentId: r.student_id,
  achievementId: r.achievement_id,
  unlockedAt: r.unlocked_at,
});

export const mapAuditLog = (r: Row): AuditLog => ({
  id: r.id,
  schoolId: r.school_id ?? null,
  actorId: r.actor_id ?? null,
  actorRole: r.actor_role ?? null,
  action: r.action,
  entityType: r.entity_type,
  entityId: r.entity_id ?? null,
  metadata: r.metadata ?? {},
  ipAddress: r.ip_address ?? null,
  createdAt: r.created_at,
});
