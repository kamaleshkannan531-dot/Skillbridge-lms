import { z } from "zod";

export const loginSchema = z.object({
  email: z.string().trim().email("Enter a valid school email address"),
  password: z.string().min(6, "Password must be at least 6 characters"),
});

export const forgotPasswordSchema = z.object({
  email: z.string().trim().email("Enter your school-issued email address"),
});

export const saveAnswerSchema = z.object({
  attemptId: z.string().min(1),
  questionId: z.string().min(1),
  selectedOptionId: z.string().nullable().optional(),
  answerText: z.string().max(8000).nullable().optional(),
});

export const submitAttemptSchema = z.object({
  attemptId: z.string().min(1),
});

export const createLessonSchema = z.object({
  moduleId: z.string().min(1),
  title: z.string().trim().min(3).max(160),
  content6_8: z.string().trim().min(10),
  content9_10: z.string().trim().min(10),
  content11_12: z.string().trim().min(10),
  videoUrl: z.string().trim().url().optional().or(z.literal("")),
  attachmentName: z.string().trim().max(160).optional().or(z.literal("")),
  attachmentUrl: z.string().trim().max(500).optional().or(z.literal("")),
  durationMinutes: z.coerce.number().int().min(1).max(180),
});

export const updateModuleSchema = z.object({
  title: z.string().trim().min(3).max(160).optional(),
  summary: z.string().trim().min(10).max(1000).optional(),
  learningObjectives: z.array(z.string().trim().min(3)).min(1).optional(),
  estimatedMinutes: z.coerce.number().int().min(5).max(300).optional(),
  isPublished: z.boolean().optional(),
  realLifeExamples: z
    .object({
      "6-8": z.string().min(5),
      "9-10": z.string().min(5),
      "11-12": z.string().min(5),
    })
    .optional(),
  practicalActivities: z
    .object({
      "6-8": z.string().min(5),
      "9-10": z.string().min(5),
      "11-12": z.string().min(5),
    })
    .optional(),
  studyNotes: z
    .object({
      "6-8": z.string().min(5),
      "9-10": z.string().min(5),
      "11-12": z.string().min(5),
    })
    .optional(),
});

export const createAssignmentSchema = z.object({
  moduleId: z.string().min(1),
  title: z.string().trim().min(3).max(160),
  instructions: z.string().trim().min(10).max(4000),
  rubric: z.string().trim().max(2000).optional(),
  targetGradeBand: z.enum(["6-8", "9-10", "11-12"]).nullable().optional(),
  maxMarks: z.coerce.number().min(1).max(100),
  dueDate: z.string().optional(),
});

export const submitAssignmentSchema = z.object({
  assignmentId: z.string().min(1),
  submissionText: z.string().trim().min(10, "Please provide your written response or reflection (min 10 characters)").max(10000),
  attachmentName: z.string().trim().max(180).optional().nullable(),
  attachmentUrl: z.string().trim().max(500).optional().nullable(),
});

export const gradeSubmissionSchema = z.object({
  submissionId: z.string().min(1),
  score: z.coerce.number().min(0),
  teacherFeedback: z.string().trim().min(2).max(2000),
});

export const gradeAttemptSchema = z.object({
  attemptId: z.string().min(1),
  teacherFeedback: z.string().trim().max(2000).optional(),
  questionGrades: z.array(
    z.object({
      questionId: z.string().min(1),
      marksAwarded: z.coerce.number().min(0),
      teacherComment: z.string().max(1000).optional(),
    })
  ),
});

export const createAssessmentSchema = z.object({
  moduleId: z.string().min(1).nullable().optional(),
  title: z.string().trim().min(3).max(160),
  description: z.string().trim().max(1000).optional(),
  targetGradeBand: z.enum(["6-8", "9-10", "11-12"]).nullable().optional(),
  durationMinutes: z.coerce.number().int().min(5).max(180),
  maxAttempts: z.coerce.number().int().min(1).max(10),
  passingMarks: z.coerce.number().min(1).max(100),
  randomizeQuestions: z.boolean().default(true),
  isFinalExam: z.boolean().default(false),
  questions: z
    .array(
      z.object({
        questionType: z.enum(["mcq", "true_false", "fill_blank", "short_answer", "descriptive"]),
        prompt: z.string().trim().min(3),
        correctAnswerText: z.string().optional(),
        explanation: z.string().optional(),
        marks: z.coerce.number().min(1).max(50),
        options: z
          .array(
            z.object({
              optionText: z.string().trim().min(1),
              isCorrect: z.boolean(),
            })
          )
          .optional(),
      })
    )
    .min(1),
});

export const createUserSchema = z.object({
  fullName: z.string().trim().min(2).max(120),
  email: z.string().trim().email(),
  role: z.enum(["student", "teacher", "admin"]),
  admissionOrStaffId: z.string().trim().min(2).max(40),
  classId: z.string().optional().nullable(),
  sectionId: z.string().optional().nullable(),
  gradeBand: z.enum(["6-8", "9-10", "11-12"]).optional().nullable(),
  accommodationExtraMinutes: z.coerce.number().int().min(0).max(180).default(0),
  guardianConsentStatus: z.enum(["pending", "verified", "not_required"]).default("verified"),
  guardianContactMasked: z.string().trim().max(80).optional().nullable(),
  password: z.string().min(6).optional(),
});

export const createAnnouncementSchema = z.object({
  title: z.string().trim().min(3).max(160),
  body: z.string().trim().min(10).max(4000),
  audienceRole: z.enum(["student", "teacher", "admin"]).nullable().optional(),
  isPinned: z.boolean().default(false),
});
