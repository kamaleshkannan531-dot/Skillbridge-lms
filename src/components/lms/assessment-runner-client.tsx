"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Clock,
  Save,
  Send,
  ShieldCheck,
  XCircle,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input, Textarea } from "@/components/ui/input";
import { useToast } from "@/components/ui/toast";
import type { Assessment, AssessmentAttempt, StudentQuestionDTO } from "@/types/lms";

interface ReviewItem {
  questionId: string;
  questionType: string;
  prompt: string;
  marks: number;
  marksAwarded: number;
  isCorrect: boolean | null;
  studentSelectedOptionId: string | null;
  studentAnswerText: string;
  correctAnswerText: string | null;
  explanation: string;
  teacherComment: string | null;
  options: Array<{ id: string; optionText: string; isCorrect: boolean }>;
}

export function AssessmentRunnerClient({
  assessment,
  pastAttempts,
  extraAccommodationMinutes,
}: {
  assessment: Assessment;
  pastAttempts: AssessmentAttempt[];
  extraAccommodationMinutes: number;
}) {
  const { toast } = useToast();
  const [phase, setPhase] = useState<"intro" | "active" | "results">("intro");
  const [loading, setLoading] = useState(false);
  const [attemptId, setAttemptId] = useState<string | null>(null);
  const [expiresAt, setExpiresAt] = useState<string | null>(null);
  const [secondsLeft, setSecondsLeft] = useState<number>(0);
  const [questions, setQuestions] = useState<StudentQuestionDTO[]>([]);
  const [currentIdx, setCurrentIdx] = useState(0);
  const [answers, setAnswers] = useState<
    Record<string, { selectedOptionId?: string | null; answerText?: string }>
  >({});
  const [saveState, setSaveState] = useState<"idle" | "saving" | "saved">("idle");
  const [resultAttempt, setResultAttempt] = useState<AssessmentAttempt | null>(null);
  const [reviewItems, setReviewItems] = useState<ReviewItem[]>([]);

  const debounceRef = useRef<NodeJS.Timeout | null>(null);

  const startOrResume = async () => {
    setLoading(true);
    try {
      const res = await fetch(`/api/assessments/${assessment.id}/start`, {
        method: "POST",
      });
      const data = await res.json();
      if (!res.ok) {
        toast({ title: data.error ?? "Cannot start assessment", variant: "error" });
        return;
      }

      setAttemptId(data.attempt.id);
      setExpiresAt(data.attempt.expiresAt);
      setQuestions(data.questions);

      const initialAnswers: Record<
        string,
        { selectedOptionId?: string | null; answerText?: string }
      > = {};
      for (const sa of data.savedAnswers ?? []) {
        initialAnswers[sa.questionId] = {
          selectedOptionId: sa.selectedOptionId,
          answerText: sa.answerText,
        };
      }
      setAnswers(initialAnswers);
      setCurrentIdx(0);
      setPhase("active");
    } catch {
      toast({ title: "Network error starting assessment", variant: "error" });
    } finally {
      setLoading(false);
    }
  };

  const persistAnswer = useCallback(
    async (
      questionId: string,
      payload: { selectedOptionId?: string | null; answerText?: string }
    ) => {
      if (!attemptId) return;
      setSaveState("saving");
      try {
        const res = await fetch(`/api/assessments/${assessment.id}/answer`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            attemptId,
            questionId,
            selectedOptionId: payload.selectedOptionId ?? null,
            answerText: payload.answerText ?? null,
          }),
        });
        if (res.ok) {
          setSaveState("saved");
        }
      } catch {
        setSaveState("idle");
      }
    },
    [assessment.id, attemptId]
  );

  const handleAnswerChange = (
    questionId: string,
    nextVal: { selectedOptionId?: string | null; answerText?: string },
    immediate = false
  ) => {
    setAnswers((prev) => ({ ...prev, [questionId]: nextVal }));
    if (debounceRef.current) clearTimeout(debounceRef.current);
    if (immediate) {
      void persistAnswer(questionId, nextVal);
    } else {
      debounceRef.current = setTimeout(() => {
        void persistAnswer(questionId, nextVal);
      }, 450);
    }
  };

  const submitAttempt = useCallback(async () => {
    if (!attemptId) return;
    setLoading(true);
    try {
      const res = await fetch(`/api/assessments/${assessment.id}/submit`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ attemptId }),
      });
      const data = await res.json();
      if (!res.ok) {
        toast({ title: data.error ?? "Submission failed", variant: "error" });
        return;
      }
      setResultAttempt(data.attempt);
      setReviewItems(data.reviewItems ?? []);
      setPhase("results");
      toast({
        title: "Assessment submitted!",
        description: data.requiresTeacherReview
          ? "Objective marks graded; descriptive response sent to your teacher."
          : `Score: ${data.attempt.totalScore}/${data.attempt.maxScore} (${data.attempt.percentage}%)`,
        variant: "success",
      });
    } catch {
      toast({ title: "Network error submitting attempt", variant: "error" });
    } finally {
      setLoading(false);
    }
  }, [assessment.id, attemptId, toast]);

  // Countdown timer when active
  useEffect(() => {
    if (phase !== "active" || !expiresAt) return;
    const tick = () => {
      const diff = Math.max(0, Math.floor((new Date(expiresAt).getTime() - Date.now()) / 1000));
      setSecondsLeft(diff);
      if (diff === 0) {
        void submitAttempt();
      }
    };
    tick();
    const interval = setInterval(tick, 1000);
    return () => clearInterval(interval);
  }, [phase, expiresAt, submitAttempt]);

  const viewExistingAttempt = async (pastAttemptId: string) => {
    setLoading(true);
    try {
      const res = await fetch(`/api/assessments/${assessment.id}/submit`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ attemptId: pastAttemptId }),
      });
      const data = await res.json();
      if (res.ok) {
        setResultAttempt(data.attempt);
        setReviewItems(data.reviewItems ?? []);
        setPhase("results");
      }
    } finally {
      setLoading(false);
    }
  };

  const formattedTime = useMemo(() => {
    const mins = Math.floor(secondsLeft / 60);
    const secs = secondsLeft % 60;
    return `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
  }, [secondsLeft]);

  const currentQuestion = questions[currentIdx];
  const answeredCount = questions.filter((q) => {
    const a = answers[q.id];
    return Boolean(a?.selectedOptionId || (a?.answerText && a.answerText.trim().length > 0));
  }).length;

  const canStartNew =
    pastAttempts.some((a) => a.status === "in_progress") ||
    pastAttempts.length < assessment.maxAttempts;

  if (phase === "intro") {
    return (
      <div className="mx-auto max-w-3xl space-y-6">
        <Link
          href="/assessments"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-muted-foreground hover:text-foreground"
        >
          <ArrowLeft className="h-4 w-4" /> Back to Assessments
        </Link>

        <Card>
          <CardHeader className="space-y-2">
            <div className="flex flex-wrap items-center gap-2">
              <Badge variant={assessment.isFinalExam ? "default" : "secondary"}>
                {assessment.isFinalExam ? "Final Assessment" : "Module Assessment"}
              </Badge>
              {extraAccommodationMinutes > 0 && (
                <Badge variant="success" className="gap-1">
                  <ShieldCheck className="h-3.5 w-3.5" />+{extraAccommodationMinutes} mins accommodation
                </Badge>
              )}
            </div>
            <CardTitle className="text-2xl">{assessment.title}</CardTitle>
            <CardDescription>{assessment.description}</CardDescription>
          </CardHeader>
          <CardContent className="space-y-5">
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              <div className="rounded-xl border p-3">
                <p className="text-xs text-muted-foreground">Time Limit</p>
                <p className="text-base font-bold">
                  {assessment.durationMinutes + extraAccommodationMinutes} mins
                </p>
              </div>
              <div className="rounded-xl border p-3">
                <p className="text-xs text-muted-foreground">Total Marks</p>
                <p className="text-base font-bold">{assessment.totalMarks}</p>
              </div>
              <div className="rounded-xl border p-3">
                <p className="text-xs text-muted-foreground">Passing Marks</p>
                <p className="text-base font-bold">{assessment.passingMarks}</p>
              </div>
              <div className="rounded-xl border p-3">
                <p className="text-xs text-muted-foreground">Attempts Used</p>
                <p className="text-base font-bold">
                  {pastAttempts.length}/{assessment.maxAttempts}
                </p>
              </div>
            </div>

            <div className="rounded-xl bg-muted/50 p-4 text-xs text-muted-foreground space-y-1">
              <p className="font-semibold text-foreground">Assessment Guidelines:</p>
              <p>• Answers save automatically as you work and can be navigated in any order.</p>
              <p>• Objective questions grade immediately; descriptive answers are reviewed by your teacher.</p>
              <p>• Correct answers and explanations unlock only after submission.</p>
            </div>

            {canStartNew ? (
              <Button size="lg" className="w-full" onClick={startOrResume} disabled={loading}>
                {loading
                  ? "Preparing Assessment..."
                  : pastAttempts.some((a) => a.status === "in_progress")
                  ? "Resume Attempt"
                  : "Begin Timed Assessment"}
              </Button>
            ) : (
              <p className="text-center text-sm font-medium text-amber-600 dark:text-amber-400">
                You have used all {assessment.maxAttempts} attempts for this assessment.
              </p>
            )}
          </CardContent>
        </Card>

        {pastAttempts.filter((a) => a.status !== "in_progress").length > 0 && (
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Previous Submissions</CardTitle>
            </CardHeader>
            <CardContent className="space-y-2">
              {pastAttempts
                .filter((a) => a.status !== "in_progress")
                .map((att) => (
                  <div
                    key={att.id}
                    className="flex flex-wrap items-center justify-between gap-2 rounded-xl border p-3"
                  >
                    <div>
                      <p className="text-sm font-semibold">Attempt #{att.attemptNumber}</p>
                      <p className="text-xs text-muted-foreground">
                        Score: {att.totalScore}/{att.maxScore} ({att.percentage}%) • Status:{" "}
                        {att.status === "submitted" ? "Pending Teacher Review" : att.passed ? "Passed" : "Needs Review"}
                      </p>
                    </div>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => viewExistingAttempt(att.id)}
                      disabled={loading}
                    >
                      Review Results
                    </Button>
                  </div>
                ))}
            </CardContent>
          </Card>
        )}
      </div>
    );
  }

  if (phase === "results" && resultAttempt) {
    return (
      <div className="mx-auto max-w-4xl space-y-6">
        <Card className="border-t-4 border-t-accent">
          <CardHeader>
            <div className="flex flex-wrap items-center justify-between gap-3">
              <Badge variant={resultAttempt.status === "submitted" ? "warning" : resultAttempt.passed ? "success" : "destructive"}>
                {resultAttempt.status === "submitted"
                  ? "Objective Graded • Descriptive Pending Review"
                  : resultAttempt.passed
                  ? "Passed"
                  : "Below Passing Mark"}
              </Badge>
              <span className="text-xs text-muted-foreground">
                Attempt #{resultAttempt.attemptNumber}
              </span>
            </div>
            <CardTitle className="text-2xl">{assessment.title} — Results</CardTitle>
            <CardDescription>
              Total Score: <strong>{resultAttempt.totalScore}</strong> / {resultAttempt.maxScore} (
              {resultAttempt.percentage}%)
            </CardDescription>
          </CardHeader>
          {resultAttempt.teacherFeedback && (
            <CardContent>
              <div className="rounded-xl bg-muted/60 p-4 text-sm">
                <strong>Teacher Feedback:</strong> {resultAttempt.teacherFeedback}
              </div>
            </CardContent>
          )}
        </Card>

        <div className="space-y-4">
          {reviewItems.map((item, idx) => (
            <Card key={item.questionId}>
              <CardHeader className="pb-2">
                <div className="flex items-center justify-between gap-2">
                  <Badge variant="outline">
                    Question {idx + 1} • {item.questionType.replace("_", " ")}
                  </Badge>
                  <Badge
                    variant={
                      item.isCorrect === true
                        ? "success"
                        : item.isCorrect === false
                        ? "destructive"
                        : "warning"
                    }
                  >
                    {item.marksAwarded}/{item.marks} marks
                  </Badge>
                </div>
                <CardTitle className="pt-2 text-base font-medium">{item.prompt}</CardTitle>
              </CardHeader>
              <CardContent className="space-y-3 text-sm">
                {item.options.length > 0 ? (
                  <div className="space-y-1.5">
                    {item.options.map((opt) => {
                      const picked = opt.id === item.studentSelectedOptionId;
                      return (
                        <div
                          key={opt.id}
                          className={`flex items-center justify-between rounded-lg border px-3 py-2 ${
                            opt.isCorrect
                              ? "border-emerald-500/50 bg-emerald-500/10"
                              : picked
                              ? "border-red-500/50 bg-red-500/10"
                              : ""
                          }`}
                        >
                          <span>{opt.optionText}</span>
                          {opt.isCorrect ? (
                            <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                          ) : picked ? (
                            <XCircle className="h-4 w-4 text-red-600" />
                          ) : null}
                        </div>
                      );
                    })}
                  </div>
                ) : (
                  <div className="space-y-2">
                    <div className="rounded-lg border bg-muted/40 p-3">
                      <p className="text-xs font-semibold text-muted-foreground">Your Answer</p>
                      <p className="mt-1">{item.studentAnswerText || "No answer entered"}</p>
                    </div>
                    {item.correctAnswerText && (
                      <div className="rounded-lg border border-emerald-500/40 bg-emerald-500/10 p-3">
                        <p className="text-xs font-semibold text-emerald-700 dark:text-emerald-300">
                          Reference Answer
                        </p>
                        <p className="mt-1">{item.correctAnswerText}</p>
                      </div>
                    )}
                  </div>
                )}

                {item.explanation && (
                  <div className="rounded-lg bg-blue-500/10 p-3 text-xs text-blue-900 dark:text-blue-200">
                    <strong>Explanation:</strong> {item.explanation}
                  </div>
                )}
                {item.teacherComment && (
                  <div className="rounded-lg bg-amber-500/10 p-3 text-xs">
                    <strong>Educator Comment:</strong> {item.teacherComment}
                  </div>
                )}
              </CardContent>
            </Card>
          ))}
        </div>

        <div className="flex justify-between">
          <Button asChild variant="outline">
            <Link href="/assessments">Back to Assessments</Link>
          </Button>
          <Button asChild>
            <Link href="/grades">View Gradebook</Link>
          </Button>
        </div>
      </div>
    );
  }

  // Active timed assessment view
  return (
    <div className="mx-auto max-w-5xl space-y-6">
      {/* Top Timer & Auto-Save Bar */}
      <div className="sticky top-16 z-20 flex flex-wrap items-center justify-between gap-3 rounded-2xl border bg-card/95 p-4 shadow-sm backdrop-blur">
        <div>
          <h1 className="text-base font-bold sm:text-lg">{assessment.title}</h1>
          <p className="text-xs text-muted-foreground">
            Answered {answeredCount} of {questions.length} questions
          </p>
        </div>

        <div className="flex items-center gap-3">
          <span className="flex items-center gap-1 text-xs text-muted-foreground" aria-live="polite">
            <Save className="h-3.5 w-3.5" />
            {saveState === "saving"
              ? "Saving..."
              : saveState === "saved"
              ? "Auto-saved"
              : "Auto-save ready"}
          </span>

          <Badge
            variant={secondsLeft < 120 ? "destructive" : "secondary"}
            className="gap-1.5 px-3 py-1 text-sm font-mono"
          >
            <Clock className="h-4 w-4" />
            {formattedTime}
          </Badge>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-4">
        {/* Question Navigation Grid */}
        <Card className="lg:col-span-1 h-fit">
          <CardHeader className="pb-3">
            <CardTitle className="text-sm">Question Navigator</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-5 gap-2 lg:grid-cols-3">
              {questions.map((q, idx) => {
                const a = answers[q.id];
                const isDone = Boolean(
                  a?.selectedOptionId || (a?.answerText && a.answerText.trim().length > 0)
                );
                const isCurrent = idx === currentIdx;
                return (
                  <button
                    key={q.id}
                    type="button"
                    onClick={() => setCurrentIdx(idx)}
                    aria-label={`Jump to question ${idx + 1}`}
                    className={`h-9 rounded-lg border text-xs font-semibold transition-colors ${
                      isCurrent
                        ? "border-primary bg-primary text-primary-foreground"
                        : isDone
                        ? "border-emerald-500/40 bg-emerald-500/15 text-emerald-700 dark:text-emerald-300"
                        : "hover:bg-muted"
                    }`}
                  >
                    {idx + 1}
                  </button>
                );
              })}
            </div>
            <Button
              type="button"
              variant="accent"
              className="mt-5 w-full"
              onClick={submitAttempt}
              disabled={loading}
            >
              <Send className="h-4 w-4" />
              {loading ? "Submitting..." : "Submit Assessment"}
            </Button>
          </CardContent>
        </Card>

        {/* Active Question Card */}
        {currentQuestion && (
          <Card className="lg:col-span-3">
            <CardHeader className="border-b">
              <div className="flex items-center justify-between">
                <Badge variant="outline" className="capitalize">
                  Question {currentIdx + 1} of {questions.length} •{" "}
                  {currentQuestion.questionType.replace("_", " ")}
                </Badge>
                <span className="text-xs font-semibold text-secondary">
                  {currentQuestion.marks} marks
                </span>
              </div>
              <CardTitle className="pt-3 text-lg leading-relaxed">
                {currentQuestion.prompt}
              </CardTitle>
            </CardHeader>

            <CardContent className="space-y-4 pt-6">
              {(currentQuestion.questionType === "mcq" ||
                currentQuestion.questionType === "true_false") && (
                <div className="space-y-2.5" role="radiogroup" aria-label={currentQuestion.prompt}>
                  {currentQuestion.options.map((opt) => {
                    const selected =
                      answers[currentQuestion.id]?.selectedOptionId === opt.id;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        role="radio"
                        aria-checked={selected}
                        onClick={() =>
                          handleAnswerChange(
                            currentQuestion.id,
                            { selectedOptionId: opt.id },
                            true
                          )
                        }
                        className={`flex w-full items-center gap-3 rounded-xl border p-4 text-left text-sm transition-colors ${
                          selected
                            ? "border-primary bg-primary/10 font-medium text-foreground"
                            : "hover:bg-muted/60"
                        }`}
                      >
                        <span
                          className={`flex h-4 w-4 shrink-0 items-center justify-center rounded-full border ${
                            selected ? "border-primary bg-primary" : "border-muted-foreground"
                          }`}
                        >
                          {selected && <span className="h-1.5 w-1.5 rounded-full bg-white" />}
                        </span>
                        <span>{opt.optionText}</span>
                      </button>
                    );
                  })}
                </div>
              )}

              {currentQuestion.questionType === "fill_blank" && (
                <div className="space-y-2">
                  <label htmlFor={`q-${currentQuestion.id}`} className="text-sm font-medium">
                    Fill in the missing word
                  </label>
                  <Input
                    id={`q-${currentQuestion.id}`}
                    value={answers[currentQuestion.id]?.answerText ?? ""}
                    onChange={(e) =>
                      handleAnswerChange(currentQuestion.id, { answerText: e.target.value })
                    }
                    placeholder="Type the missing word..."
                  />
                </div>
              )}

              {currentQuestion.questionType === "short_answer" && (
                <div className="space-y-2">
                  <label htmlFor={`q-${currentQuestion.id}`} className="text-sm font-medium">
                    Short Answer (1–2 sentences)
                  </label>
                  <Input
                    id={`q-${currentQuestion.id}`}
                    value={answers[currentQuestion.id]?.answerText ?? ""}
                    onChange={(e) =>
                      handleAnswerChange(currentQuestion.id, { answerText: e.target.value })
                    }
                    placeholder="Write a concise answer..."
                  />
                </div>
              )}

              {currentQuestion.questionType === "descriptive" && (
                <div className="space-y-2">
                  <label htmlFor={`q-${currentQuestion.id}`} className="text-sm font-medium">
                    Descriptive Response (Reviewed by your teacher)
                  </label>
                  <Textarea
                    id={`q-${currentQuestion.id}`}
                    rows={6}
                    value={answers[currentQuestion.id]?.answerText ?? ""}
                    onChange={(e) =>
                      handleAnswerChange(currentQuestion.id, { answerText: e.target.value })
                    }
                    placeholder="Write a clear, structured response..."
                  />
                </div>
              )}

              {secondsLeft > 0 && secondsLeft < 60 && (
                <div className="flex items-center gap-2 rounded-lg bg-amber-500/10 p-3 text-xs text-amber-700 dark:text-amber-300">
                  <AlertTriangle className="h-4 w-4 shrink-0" />
                  Less than 1 minute remaining. Your saved answers will auto-submit when time expires.
                </div>
              )}

              <div className="flex items-center justify-between border-t pt-4">
                <Button
                  type="button"
                  variant="outline"
                  disabled={currentIdx === 0}
                  onClick={() => setCurrentIdx((i) => Math.max(0, i - 1))}
                >
                  <ArrowLeft className="h-4 w-4" /> Previous
                </Button>

                {currentIdx < questions.length - 1 ? (
                  <Button
                    type="button"
                    onClick={() => setCurrentIdx((i) => Math.min(questions.length - 1, i + 1))}
                  >
                    Next <ArrowRight className="h-4 w-4" />
                  </Button>
                ) : (
                  <Button type="button" variant="accent" onClick={submitAttempt} disabled={loading}>
                    <Send className="h-4 w-4" /> Finish & Submit
                  </Button>
                )}
              </div>
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  );
}
