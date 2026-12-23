import { describe, expect, it } from "vitest";
import {
  buildAttemptQuestionOrder,
  computeEffectiveDeadline,
  gradeObjectiveQuestion,
  sanitizeQuestionsForStudent,
} from "@/lib/assessment/engine";
import type { Question, QuestionOption } from "@/types/lms";

const sampleQuestions: Question[] = [
  {
    id: "q1",
    schoolId: "sch-1",
    assessmentId: "asmt-1",
    questionType: "mcq",
    prompt: "What does PPF stand for?",
    correctAnswerText: null,
    explanation: "Present-Past-Future",
    marks: 2,
    orderIndex: 1,
    isInBank: true,
  },
  {
    id: "q2",
    schoolId: "sch-1",
    assessmentId: "asmt-1",
    questionType: "true_false",
    prompt: "Active listening includes paraphrasing.",
    correctAnswerText: "true",
    explanation: "Yes, paraphrasing confirms accuracy.",
    marks: 2,
    orderIndex: 2,
    isInBank: true,
  },
  {
    id: "q3",
    schoolId: "sch-1",
    assessmentId: "asmt-1",
    questionType: "fill_blank",
    prompt: "Replace filler words with a silent ____.",
    correctAnswerText: "pause",
    explanation: "Silent pauses help clarity.",
    marks: 2,
    orderIndex: 3,
    isInBank: true,
  },
  {
    id: "q4",
    schoolId: "sch-1",
    assessmentId: "asmt-1",
    questionType: "descriptive",
    prompt: "Write a 3-sentence introduction.",
    correctAnswerText: null,
    explanation: "Graded by teacher.",
    marks: 5,
    orderIndex: 4,
    isInBank: true,
  },
];

const sampleOptions: QuestionOption[] = [
  { id: "o1", schoolId: "sch-1", questionId: "q1", optionText: "Present-Past-Future", isCorrect: true, orderIndex: 1 },
  { id: "o2", schoolId: "sch-1", questionId: "q1", optionText: "Plan-Pause-Forget", isCorrect: false, orderIndex: 2 },
  { id: "o3", schoolId: "sch-1", questionId: "q2", optionText: "True", isCorrect: true, orderIndex: 1 },
  { id: "o4", schoolId: "sch-1", questionId: "q2", optionText: "False", isCorrect: false, orderIndex: 2 },
];

describe("Assessment Engine", () => {
  it("strips answer keys, correctAnswerText, and explanations before submission", () => {
    const order = buildAttemptQuestionOrder(sampleQuestions, false);
    const sanitized = sanitizeQuestionsForStudent(sampleQuestions, sampleOptions, order);
    expect(sanitized).toHaveLength(4);
    const json = JSON.stringify(sanitized);
    expect(json).not.toContain("isCorrect");
    expect(json).not.toContain("correctAnswerText");
    expect(json).not.toContain("explanation");
    expect(json).not.toContain("pause");
  });

  it("grades MCQ, True/False, and Fill-in-Blank objectively and flags Descriptive for teacher review", () => {
    const mcqRes = gradeObjectiveQuestion(sampleQuestions[0], sampleOptions, {
      selectedOptionId: "o1",
      answerText: null,
    });
    expect(mcqRes.isCorrect).toBe(true);
    expect(mcqRes.marksAwarded).toBe(2);

    const tfWrong = gradeObjectiveQuestion(sampleQuestions[1], sampleOptions, {
      selectedOptionId: "o4",
      answerText: null,
    });
    expect(tfWrong.isCorrect).toBe(false);
    expect(tfWrong.marksAwarded).toBe(0);

    const fillRes = gradeObjectiveQuestion(sampleQuestions[2], sampleOptions, {
      selectedOptionId: null,
      answerText: "  Pause! ",
    });
    expect(fillRes.isCorrect).toBe(true);
    expect(fillRes.marksAwarded).toBe(2);

    const descRes = gradeObjectiveQuestion(sampleQuestions[3], sampleOptions, {
      selectedOptionId: null,
      answerText: "Hello, I am a Class 9 student.",
    });
    expect(descRes.requiresManualReview).toBe(true);
    expect(descRes.marksAwarded).toBe(0);
  });

  it("adds student accommodation extra minutes to assessment deadline", () => {
    const start = "2026-12-23T10:00:00.000Z";
    const standard = computeEffectiveDeadline(start, 15, 0);
    const accommodated = computeEffectiveDeadline(start, 15, 10);
    expect((accommodated.getTime() - standard.getTime()) / 60_000).toBe(10);
  });
});
