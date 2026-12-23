export type UserRole = "student" | "teacher" | "admin";
export type GradeBand = "6-8" | "9-10" | "11-12";
export type QuestionType =
  | "mcq"
  | "true_false"
  | "fill_blank"
  | "short_answer"
  | "descriptive";
export type AttemptStatus = "in_progress" | "submitted" | "graded";
export type SubmissionStatus = "draft" | "submitted" | "graded" | "returned";
export type ConsentStatus = "pending" | "verified" | "not_required";

export interface School {
  id: string;
  name: string;
  code: string;
  address?: string | null;
  city?: string | null;
  state?: string | null;
  contactEmail?: string | null;
  principalName?: string | null;
  dataRetentionDays: number;
  requireGuardianConsent: boolean;
  isDemo: boolean;
  isActive: boolean;
  createdAt: string;
}

export interface SchoolClass {
  id: string;
  schoolId: string;
  gradeNumber: number;
  name: string;
  gradeBand: GradeBand;
  academicYear: string;
}

export interface Section {
  id: string;
  schoolId: string;
  classId: string;
  name: string;
  teacherId?: string | null;
}

export interface UserProfile {
  id: string;
  schoolId: string;
  role: UserRole;
  fullName: string;
  email: string;
  admissionOrStaffId: string;
  classId?: string | null;
  sectionId?: string | null;
  gradeBand?: GradeBand | null;
  accommodationExtraMinutes: number;
  guardianConsentStatus: ConsentStatus;
  guardianContactMasked?: string | null;
  guardianConsentAt?: string | null;
  preferredTheme: "light" | "dark" | "system";
  isActive: boolean;
  deletionRequestedAt?: string | null;
  createdAt: string;
}

export interface Course {
  id: string;
  schoolId: string;
  code: string;
  title: string;
  subtitle?: string | null;
  description: string;
  passingPercentage: number;
  certificateMinCompletion: number;
  isPublished: boolean;
}

export interface PracticeItem {
  prompt: string;
  hint: string;
  sampleAnswer: string;
}

export interface CourseModule {
  id: string;
  schoolId: string;
  courseId: string;
  orderIndex: number;
  title: string;
  summary: string;
  learningObjectives: string[];
  realLifeExamples: Record<GradeBand, string>;
  practicalActivities: Record<GradeBand, string>;
  studyNotes: Record<GradeBand, string>;
  practiceQuestions: PracticeItem[];
  estimatedMinutes: number;
  isPublished: boolean;
}

export interface Lesson {
  id: string;
  schoolId: string;
  moduleId: string;
  orderIndex: number;
  title: string;
  content6_8: string;
  content9_10: string;
  content11_12: string;
  videoUrl?: string | null;
  attachmentUrl?: string | null;
  attachmentName?: string | null;
  durationMinutes: number;
  isPublished: boolean;
}

export interface LessonProgress {
  id: string;
  schoolId: string;
  studentId: string;
  moduleId: string;
  lessonId: string;
  isCompleted: boolean;
  timeSpentSeconds: number;
  completedAt?: string | null;
  lastAccessedAt: string;
}

export interface QuestionOption {
  id: string;
  schoolId: string;
  questionId: string;
  optionText: string;
  isCorrect: boolean;
  orderIndex: number;
}

export interface Question {
  id: string;
  schoolId: string;
  assessmentId: string;
  questionType: QuestionType;
  prompt: string;
  correctAnswerText?: string | null;
  explanation?: string | null;
  marks: number;
  orderIndex: number;
  isInBank: boolean;
  options?: QuestionOption[];
}

export interface Assessment {
  id: string;
  schoolId: string;
  courseId: string;
  moduleId?: string | null;
  title: string;
  description?: string | null;
  targetGradeBand?: GradeBand | null;
  durationMinutes: number;
  maxAttempts: number;
  passingMarks: number;
  totalMarks: number;
  randomizeQuestions: boolean;
  isFinalExam: boolean;
  isPublished: boolean;
  availableFrom?: string | null;
  availableUntil?: string | null;
}

export interface AssessmentAttempt {
  id: string;
  schoolId: string;
  assessmentId: string;
  studentId: string;
  attemptNumber: number;
  questionOrder: string[];
  status: AttemptStatus;
  startedAt: string;
  expiresAt: string;
  submittedAt?: string | null;
  objectiveScore: number;
  descriptiveScore: number;
  totalScore: number;
  maxScore: number;
  percentage: number;
  passed: boolean;
  teacherFeedback?: string | null;
  gradedBy?: string | null;
  gradedAt?: string | null;
}

export interface StudentAnswer {
  id: string;
  schoolId: string;
  attemptId: string;
  questionId: string;
  selectedOptionId?: string | null;
  answerText?: string | null;
  isCorrect?: boolean | null;
  marksAwarded: number;
  teacherComment?: string | null;
  savedAt: string;
}

export interface Assignment {
  id: string;
  schoolId: string;
  courseId: string;
  moduleId?: string | null;
  title: string;
  instructions: string;
  rubric?: string | null;
  targetGradeBand?: GradeBand | null;
  maxMarks: number;
  dueDate?: string | null;
  isPublished: boolean;
}

export interface Submission {
  id: string;
  schoolId: string;
  assignmentId: string;
  studentId: string;
  submissionText?: string | null;
  attachmentUrl?: string | null;
  attachmentName?: string | null;
  status: SubmissionStatus;
  submittedAt: string;
  score?: number | null;
  teacherFeedback?: string | null;
  gradedBy?: string | null;
  gradedAt?: string | null;
}

export interface GradeEntry {
  id: string;
  schoolId: string;
  studentId: string;
  courseId: string;
  moduleId?: string | null;
  sourceType: "assessment" | "assignment";
  sourceId: string;
  title: string;
  score: number;
  maxScore: number;
  percentage: number;
  feedback?: string | null;
  gradedBy?: string | null;
  gradedAt: string;
}

export interface Announcement {
  id: string;
  schoolId: string;
  title: string;
  body: string;
  audienceRole?: UserRole | null;
  sectionId?: string | null;
  isPinned: boolean;
  publishedBy?: string | null;
  publishedAt: string;
}

export interface Certificate {
  id: string;
  schoolId: string;
  studentId: string;
  courseId: string;
  certificateCode: string;
  studentNameSnapshot: string;
  schoolNameSnapshot: string;
  courseTitleSnapshot: string;
  completionPercentage: number;
  issuedAt: string;
  revokedAt?: string | null;
}

export interface Achievement {
  id: string;
  schoolId?: string | null;
  code: string;
  title: string;
  description: string;
  badgeIcon: string;
  milestoneType: "module_count" | "assessment_pass" | "assignment_count" | "course_complete";
  threshold: number;
}

export interface StudentAchievement {
  id: string;
  schoolId: string;
  studentId: string;
  achievementId: string;
  unlockedAt: string;
}

export interface AuditLog {
  id: string;
  schoolId?: string | null;
  actorId?: string | null;
  actorRole?: UserRole | null;
  action: string;
  entityType: string;
  entityId?: string | null;
  metadata: Record<string, unknown>;
  ipAddress?: string | null;
  createdAt: string;
}

// Public-safe stripped question view sent to students BEFORE submission
export interface StudentQuestionDTO {
  id: string;
  questionType: QuestionType;
  prompt: string;
  marks: number;
  orderIndex: number;
  options: Array<{
    id: string;
    optionText: string;
    orderIndex: number;
  }>;
}
