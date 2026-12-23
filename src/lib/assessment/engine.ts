import type {
  Question,
  QuestionOption,
  StudentAnswer,
  StudentQuestionDTO,
} from "@/types/lms";

export function buildAttemptQuestionOrder(
  questions: Question[],
  randomize: boolean
): string[] {
  const ordered = [...questions].sort((a, b) => a.orderIndex - b.orderIndex);
  if (!randomize) {
    return ordered.map((q) => q.id);
  }
  // Fisher-Yates shuffle
  const ids = ordered.map((q) => q.id);
  for (let i = ids.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [ids[i], ids[j]] = [ids[j], ids[i]];
  }
  return ids;
}

/**
 * Strips all answer keys (`isCorrect`, `correctAnswerText`, `explanation`)
 * before sending assessment payloads to a student during an active attempt.
 */
export function sanitizeQuestionsForStudent(
  questions: Question[],
  options: QuestionOption[],
  questionOrder: string[]
): StudentQuestionDTO[] {
  const byId = new Map(questions.map((q) => [q.id, q]));
  const result: StudentQuestionDTO[] = [];

  questionOrder.forEach((qId, idx) => {
    const q = byId.get(qId);
    if (!q) return;

    const qOpts = options
      .filter((o) => o.questionId === q.id)
      .sort((a, b) => a.orderIndex - b.orderIndex)
      .map((o) => ({
        id: o.id,
        optionText: o.optionText,
        orderIndex: o.orderIndex,
      }));

    result.push({
      id: q.id,
      questionType: q.questionType,
      prompt: q.prompt,
      marks: q.marks,
      orderIndex: idx + 1,
      options: qOpts,
    });
  });

  return result;
}

export function computeEffectiveDeadline(
  startedAtIso: string,
  durationMinutes: number,
  accommodationExtraMinutes: number
): Date {
  const start = new Date(startedAtIso).getTime();
  const totalMinutes = Math.max(1, durationMinutes) + Math.max(0, accommodationExtraMinutes);
  return new Date(start + totalMinutes * 60_000);
}

function normalizeText(value: string | null | undefined): string {
  return (value ?? "")
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

export interface GradedQuestionResult {
  questionId: string;
  isCorrect: boolean | null;
  marksAwarded: number;
  requiresManualReview: boolean;
}

export function gradeObjectiveQuestion(
  question: Question,
  options: QuestionOption[],
  answer: Pick<StudentAnswer, "selectedOptionId" | "answerText"> | undefined
): GradedQuestionResult {
  if (question.questionType === "descriptive") {
    return {
      questionId: question.id,
      isCorrect: null,
      marksAwarded: 0,
      requiresManualReview: true,
    };
  }

  if (!answer) {
    return {
      questionId: question.id,
      isCorrect: false,
      marksAwarded: 0,
      requiresManualReview: false,
    };
  }

  if (question.questionType === "mcq" || question.questionType === "true_false") {
    const qOpts = options.filter((o) => o.questionId === question.id);
    const selected = qOpts.find((o) => o.id === answer.selectedOptionId);
    const isCorrect = Boolean(selected?.isCorrect);
    return {
      questionId: question.id,
      isCorrect,
      marksAwarded: isCorrect ? question.marks : 0,
      requiresManualReview: false,
    };
  }

  if (question.questionType === "fill_blank") {
    const expected = normalizeText(question.correctAnswerText);
    const actual = normalizeText(answer.answerText);
    const isCorrect = Boolean(expected && actual === expected);
    return {
      questionId: question.id,
      isCorrect,
      marksAwarded: isCorrect ? question.marks : 0,
      requiresManualReview: false,
    };
  }

  // short_answer: keyword match auto-score + allow teacher adjustment
  const keywords = normalizeText(question.correctAnswerText)
    .split(" ")
    .filter((w) => w.length > 2);
  const actual = normalizeText(answer.answerText);
  if (keywords.length === 0) {
    const hasContent = actual.length >= 4;
    return {
      questionId: question.id,
      isCorrect: hasContent ? null : false,
      marksAwarded: 0,
      requiresManualReview: hasContent,
    };
  }

  const hits = keywords.filter((kw) => actual.includes(kw)).length;
  const ratio = hits / keywords.length;
  if (ratio >= 0.5) {
    return {
      questionId: question.id,
      isCorrect: true,
      marksAwarded: question.marks,
      requiresManualReview: false,
    };
  }

  return {
    questionId: question.id,
    isCorrect: false,
    marksAwarded: 0,
    requiresManualReview: actual.length > 0,
  };
}
