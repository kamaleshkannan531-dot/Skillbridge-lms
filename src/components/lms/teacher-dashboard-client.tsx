"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import {
  BookPlus,
  CheckCircle2,
  ClipboardCheck,
  Download,
  FilePlus2,
  Users,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input, Textarea } from "@/components/ui/input";
import { Progress } from "@/components/ui/progress";
import { useToast } from "@/components/ui/toast";
import type {
  AssessmentAttempt,
  CourseModule,
  Lesson,
  Question,
  StudentAnswer,
  Submission,
} from "@/types/lms";

interface TeacherStudentRow {
  id: string;
  fullName: string;
  admissionId: string;
  className: string;
  sectionName: string;
  gradeBand: string;
  completionPct: number;
  avgScore: number;
}

export function TeacherDashboardClient({
  students,
  pendingSubmissions,
  pendingAttempts,
  attemptDetails,
  modules,
  lessons,
}: {
  students: TeacherStudentRow[];
  pendingSubmissions: Array<Submission & { studentName: string; assignmentTitle: string }>;
  pendingAttempts: Array<AssessmentAttempt & { studentName: string; assessmentTitle: string }>;
  attemptDetails: Record<
    string,
    Array<{ question: Question; answer?: StudentAnswer }>
  >;
  modules: CourseModule[];
  lessons: Lesson[];
}) {
  const router = useRouter();
  const { toast } = useToast();
  const [tab, setTab] = useState<"overview" | "evaluate" | "author">("overview");

  // Assignment grading state
  const [subScores, setSubScores] = useState<Record<string, string>>({});
  const [subFeedback, setSubFeedback] = useState<Record<string, string>>({});

  // Descriptive attempt grading state
  const [descScores, setDescScores] = useState<Record<string, string>>({});
  const [attemptFeedback, setAttemptFeedback] = useState<Record<string, string>>({});

  // Create / Edit Lesson state
  const [lessonMode, setLessonMode] = useState<"create" | "edit">("create");
  const [editLessonId, setEditLessonId] = useState(lessons[0]?.id ?? "");
  const [lessonModId, setLessonModId] = useState(modules[0]?.id ?? "");
  const [lessonTitle, setLessonTitle] = useState("");
  const [lesson68, setLesson68] = useState("");
  const [lesson910, setLesson910] = useState("");
  const [lesson1112, setLesson1112] = useState("");
  const [lessonVideoUrl, setLessonVideoUrl] = useState("");
  const [lessonAttachment, setLessonAttachment] = useState("");
  const [lessonAttachmentUrl, setLessonAttachmentUrl] = useState("");

  // Create Assignment state
  const [asgModId, setAsgModId] = useState(modules[0]?.id ?? "");
  const [asgTitle, setAsgTitle] = useState("");
  const [asgInstructions, setAsgInstructions] = useState("");
  const [asgMaxMarks, setAsgMaxMarks] = useState("20");

  // Create Quiz state
  const [quizModId, setQuizModId] = useState(modules[0]?.id ?? "");
  const [quizTitle, setQuizTitle] = useState("");
  const [quizDuration, setQuizDuration] = useState("15");
  const [quizPrompt, setQuizPrompt] = useState("");
  const [quizOpt1, setQuizOpt1] = useState("");
  const [quizOpt2, setQuizOpt2] = useState("");
  const [quizDescPrompt, setQuizDescPrompt] = useState("");

  const [busy, setBusy] = useState(false);

  const gradeSubmission = async (submissionId: string) => {
    setBusy(true);
    try {
      const res = await fetch("/api/teacher/grade-submission", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          submissionId,
          score: Number(subScores[submissionId] ?? 15),
          teacherFeedback: subFeedback[submissionId] ?? "Well done! Clear practical effort.",
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        toast({ title: data.error ?? "Grading failed", variant: "error" });
        return;
      }
      toast({ title: "Assignment graded & recorded!", variant: "success" });
      router.refresh();
    } finally {
      setBusy(false);
    }
  };

  const gradeAttempt = async (attemptId: string) => {
    const items = attemptDetails[attemptId] ?? [];
    const questionGrades = items.map(({ question, answer }) => {
      const key = `${attemptId}:${question.id}`;
      const manual = descScores[key];
      return {
        questionId: question.id,
        marksAwarded:
          manual !== undefined
            ? Number(manual)
            : answer?.marksAwarded ?? (question.questionType === "descriptive" ? question.marks : 0),
        teacherComment:
          question.questionType === "descriptive" ? "Reviewed by educator." : undefined,
      };
    });

    setBusy(true);
    try {
      const res = await fetch("/api/teacher/grade-attempt", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          attemptId,
          teacherFeedback: attemptFeedback[attemptId] ?? "Thoughtful reflection!",
          questionGrades,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        toast({ title: data.error ?? "Failed to save grades", variant: "error" });
        return;
      }
      toast({ title: "Assessment evaluated!", variant: "success" });
      router.refresh();
    } finally {
      setBusy(false);
    }
  };

  const loadLessonIntoEditor = (id: string) => {
    setEditLessonId(id);
    const l = lessons.find((item) => item.id === id);
    if (l) {
      setLessonModId(l.moduleId);
      setLessonTitle(l.title);
      setLesson68(l.content6_8);
      setLesson910(l.content9_10);
      setLesson1112(l.content11_12);
      setLessonVideoUrl(l.videoUrl ?? "");
      setLessonAttachment(l.attachmentName ?? "");
      setLessonAttachmentUrl(l.attachmentUrl ?? "");
    }
  };

  const handleMaterialUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setBusy(true);
    try {
      const formData = new FormData();
      formData.append("file", file);
      formData.append("bucket", "study-materials");
      const res = await fetch("/api/upload", { method: "POST", body: formData });
      const data = await res.json();
      if (!res.ok) {
        toast({ title: data.error ?? "Upload failed", variant: "error" });
        return;
      }
      setLessonAttachment(data.fileName);
      setLessonAttachmentUrl(data.attachmentUrl ?? "");
      toast({ title: `Material uploaded: ${data.fileName}`, variant: "success" });
    } finally {
      setBusy(false);
    }
  };

  const handleCreateLesson = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    try {
      const isEdit = lessonMode === "edit";
      const res = await fetch("/api/teacher/lessons", {
        method: isEdit ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          lessonId: isEdit ? editLessonId : undefined,
          moduleId: lessonModId,
          title: lessonTitle,
          content6_8: lesson68,
          content9_10: lesson910,
          content11_12: lesson1112,
          videoUrl: lessonVideoUrl,
          attachmentName: lessonAttachment,
          attachmentUrl: lessonAttachmentUrl,
          durationMinutes: 15,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        toast({ title: data.error ?? "Failed to save lesson", variant: "error" });
        return;
      }
      toast({
        title: isEdit ? "Lesson updated!" : "Lesson published!",
        variant: "success",
      });
      if (!isEdit) {
        setLessonTitle("");
        setLesson68("");
        setLesson910("");
        setLesson1112("");
        setLessonVideoUrl("");
        setLessonAttachment("");
        setLessonAttachmentUrl("");
      }
      router.refresh();
    } finally {
      setBusy(false);
    }
  };

  const handleCreateAssignment = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    try {
      const res = await fetch("/api/assignments", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          moduleId: asgModId,
          title: asgTitle,
          instructions: asgInstructions,
          maxMarks: Number(asgMaxMarks || 20),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        toast({ title: data.error ?? "Failed to create assignment", variant: "error" });
        return;
      }
      toast({ title: "Assignment created!", variant: "success" });
      setAsgTitle("");
      setAsgInstructions("");
      router.refresh();
    } finally {
      setBusy(false);
    }
  };

  const handleCreateQuiz = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    try {
      const res = await fetch("/api/assessments", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          moduleId: quizModId,
          title: quizTitle,
          durationMinutes: Number(quizDuration || 15),
          maxAttempts: 3,
          passingMarks: 4,
          randomizeQuestions: true,
          questions: [
            {
              questionType: "mcq",
              prompt: quizPrompt,
              marks: 2,
              explanation: "Correct answer selected by teacher.",
              options: [
                { optionText: quizOpt1, isCorrect: true },
                { optionText: quizOpt2, isCorrect: false },
              ],
            },
            {
              questionType: "descriptive",
              prompt: quizDescPrompt,
              marks: 5,
              explanation: "Reviewed manually by teacher.",
            },
          ],
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        toast({ title: data.error ?? "Failed to create quiz", variant: "error" });
        return;
      }
      toast({ title: "Quiz created!", variant: "success" });
      setQuizTitle("");
      setQuizPrompt("");
      setQuizOpt1("");
      setQuizOpt2("");
      setQuizDescPrompt("");
      router.refresh();
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="mx-auto max-w-7xl space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold sm:text-3xl">Teacher Workspace</h1>
          <p className="text-sm text-muted-foreground">
            Monitor assigned classes, evaluate student work, author lessons, and export class reports.
          </p>
        </div>
        <Button asChild variant="outline">
          <a href="/api/teacher/reports/export">
            <Download className="h-4 w-4" /> Export Class Report (CSV)
          </a>
        </Button>
      </div>

      {/* KPI Strip */}
      <div className="grid gap-4 sm:grid-cols-3">
        <Card>
          <CardHeader className="pb-2">
            <CardDescription>Assigned Students</CardDescription>
            <CardTitle className="flex items-center justify-between text-3xl">
              {students.length}
              <Users className="h-6 w-6 text-secondary" />
            </CardTitle>
          </CardHeader>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardDescription>Pending Assignment Reviews</CardDescription>
            <CardTitle className="flex items-center justify-between text-3xl">
              {pendingSubmissions.length}
              <ClipboardCheck className="h-6 w-6 text-amber-500" />
            </CardTitle>
          </CardHeader>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardDescription>Descriptive Assessments to Grade</CardDescription>
            <CardTitle className="flex items-center justify-between text-3xl">
              {pendingAttempts.length}
              <CheckCircle2 className="h-6 w-6 text-accent" />
            </CardTitle>
          </CardHeader>
        </Card>
      </div>

      {/* Tab Selector */}
      <div className="flex flex-wrap gap-2 border-b pb-3">
        <Button
          type="button"
          variant={tab === "overview" ? "default" : "outline"}
          onClick={() => setTab("overview")}
        >
          Class Performance ({students.length})
        </Button>
        <Button
          type="button"
          variant={tab === "evaluate" ? "default" : "outline"}
          onClick={() => setTab("evaluate")}
        >
          Evaluation Queue ({pendingSubmissions.length + pendingAttempts.length})
        </Button>
        <Button
          type="button"
          variant={tab === "author" ? "default" : "outline"}
          onClick={() => setTab("author")}
        >
          Create Lesson, Quiz & Assignment
        </Button>
      </div>

      {tab === "overview" && (
        <Card>
          <CardHeader>
            <CardTitle>Student Progress & Performance</CardTitle>
            <CardDescription>Live progress across your assigned sections</CardDescription>
          </CardHeader>
          <CardContent className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b text-xs uppercase text-muted-foreground">
                  <th className="py-3 pr-4">Student</th>
                  <th className="py-3 pr-4">ID</th>
                  <th className="py-3 pr-4">Class / Section</th>
                  <th className="py-3 pr-4">Completion</th>
                  <th className="py-3">Avg Score</th>
                </tr>
              </thead>
              <tbody className="divide-y">
                {students.map((s) => (
                  <tr key={s.id}>
                    <td className="py-3 pr-4 font-medium">{s.fullName}</td>
                    <td className="py-3 pr-4 font-mono text-xs">{s.admissionId}</td>
                    <td className="py-3 pr-4">
                      {s.className} • {s.sectionName}
                    </td>
                    <td className="py-3 pr-4 w-44">
                      <div className="flex items-center gap-2">
                        <Progress value={s.completionPct} />
                        <span className="text-xs font-medium">{s.completionPct}%</span>
                      </div>
                    </td>
                    <td className="py-3">
                      <Badge variant={s.avgScore >= 60 ? "success" : "outline"}>
                        {s.avgScore}%
                      </Badge>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </CardContent>
        </Card>
      )}

      {tab === "evaluate" && (
        <div className="space-y-6">
          {/* Assignment Submissions Queue */}
          <Card>
            <CardHeader>
              <CardTitle className="text-lg">Assignment Submissions Queue</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              {pendingSubmissions.length === 0 ? (
                <p className="text-sm text-muted-foreground">No pending assignment submissions.</p>
              ) : (
                pendingSubmissions.map((sub) => (
                  <div key={sub.id} className="rounded-xl border p-4 space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <p className="font-semibold">{sub.assignmentTitle}</p>
                        <p className="text-xs text-muted-foreground">Submitted by {sub.studentName}</p>
                      </div>
                      <Badge variant="warning">Needs Grading</Badge>
                    </div>
                    <p className="rounded-lg bg-muted/50 p-3 text-sm whitespace-pre-line">
                      {sub.submissionText}
                    </p>
                    <div className="grid gap-3 sm:grid-cols-3">
                      <Input
                        type="number"
                        min={0}
                        max={20}
                        placeholder="Score (0-20)"
                        value={subScores[sub.id] ?? ""}
                        onChange={(e) =>
                          setSubScores((p) => ({ ...p, [sub.id]: e.target.value }))
                        }
                      />
                      <Input
                        className="sm:col-span-2"
                        placeholder="Individual feedback for student..."
                        value={subFeedback[sub.id] ?? ""}
                        onChange={(e) =>
                          setSubFeedback((p) => ({ ...p, [sub.id]: e.target.value }))
                        }
                      />
                    </div>
                    <Button
                      size="sm"
                      disabled={busy}
                      onClick={() => gradeSubmission(sub.id)}
                    >
                      Save Grade & Feedback
                    </Button>
                  </div>
                ))
              )}
            </CardContent>
          </Card>

          {/* Descriptive Assessment Attempts Queue */}
          <Card>
            <CardHeader>
              <CardTitle className="text-lg">Descriptive Assessment Review Queue</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              {pendingAttempts.length === 0 ? (
                <p className="text-sm text-muted-foreground">No descriptive attempts pending review.</p>
              ) : (
                pendingAttempts.map((att) => {
                  const items = attemptDetails[att.id] ?? [];
                  return (
                    <div key={att.id} className="rounded-xl border p-4 space-y-3">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div>
                          <p className="font-semibold">{att.assessmentTitle}</p>
                          <p className="text-xs text-muted-foreground">
                            Student: {att.studentName} • Objective Score: {att.objectiveScore}
                          </p>
                        </div>
                        <Badge variant="warning">Review Required</Badge>
                      </div>

                      {items
                        .filter((i) => i.question.questionType === "descriptive" || i.question.questionType === "short_answer")
                        .map(({ question, answer }) => {
                          const key = `${att.id}:${question.id}`;
                          return (
                            <div key={question.id} className="rounded-lg bg-muted/50 p-3 space-y-2 text-sm">
                              <p className="font-medium">
                                {question.prompt} ({question.marks} marks)
                              </p>
                              <p className="text-muted-foreground">
                                Student answer: {answer?.answerText || "No response"}
                              </p>
                              <Input
                                type="number"
                                min={0}
                                max={question.marks}
                                placeholder={`Marks (0-${question.marks})`}
                                value={descScores[key] ?? ""}
                                onChange={(e) =>
                                  setDescScores((p) => ({ ...p, [key]: e.target.value }))
                                }
                              />
                            </div>
                          );
                        })}

                      <Input
                        placeholder="Overall assessment feedback..."
                        value={attemptFeedback[att.id] ?? ""}
                        onChange={(e) =>
                          setAttemptFeedback((p) => ({ ...p, [att.id]: e.target.value }))
                        }
                      />
                      <Button size="sm" disabled={busy} onClick={() => gradeAttempt(att.id)}>
                        Finalize Assessment Grade
                      </Button>
                    </div>
                  );
                })
              )}
            </CardContent>
          </Card>
        </div>
      )}

      {tab === "author" && (
        <div className="grid gap-6 lg:grid-cols-2">
          {/* Create or Edit Lesson */}
          <Card>
            <CardHeader>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <CardTitle className="flex items-center gap-2 text-lg">
                  <BookPlus className="h-5 w-5 text-secondary" />
                  Create or Edit Lesson & Material
                </CardTitle>
                <div className="flex gap-1.5">
                  <Button
                    type="button"
                    size="sm"
                    variant={lessonMode === "create" ? "default" : "outline"}
                    onClick={() => {
                      setLessonMode("create");
                      setLessonTitle("");
                      setLesson68("");
                      setLesson910("");
                      setLesson1112("");
                      setLessonVideoUrl("");
                      setLessonAttachment("");
                      setLessonAttachmentUrl("");
                    }}
                  >
                    New Lesson
                  </Button>
                  <Button
                    type="button"
                    size="sm"
                    variant={lessonMode === "edit" ? "default" : "outline"}
                    onClick={() => {
                      setLessonMode("edit");
                      if (lessons[0]) loadLessonIntoEditor(lessons[0].id);
                    }}
                  >
                    Edit Existing
                  </Button>
                </div>
              </div>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleCreateLesson} className="space-y-3">
                {lessonMode === "edit" ? (
                  <select
                    value={editLessonId}
                    onChange={(e) => loadLessonIntoEditor(e.target.value)}
                    className="flex h-10 w-full rounded-lg border border-input bg-background px-3 text-sm"
                  >
                    {lessons.map((l) => (
                      <option key={l.id} value={l.id}>
                        {l.title}
                      </option>
                    ))}
                  </select>
                ) : (
                  <select
                    value={lessonModId}
                    onChange={(e) => setLessonModId(e.target.value)}
                    className="flex h-10 w-full rounded-lg border border-input bg-background px-3 text-sm"
                  >
                    {modules.map((m) => (
                      <option key={m.id} value={m.id}>
                        Module {m.orderIndex}: {m.title}
                      </option>
                    ))}
                  </select>
                )}
                <Input
                  required
                  placeholder="Lesson Title"
                  value={lessonTitle}
                  onChange={(e) => setLessonTitle(e.target.value)}
                />
                <Input
                  placeholder="Optional Video Embed URL (https://...)"
                  value={lessonVideoUrl}
                  onChange={(e) => setLessonVideoUrl(e.target.value)}
                />
                <Textarea
                  required
                  rows={2}
                  placeholder="Content for Classes 6–8"
                  value={lesson68}
                  onChange={(e) => setLesson68(e.target.value)}
                />
                <Textarea
                  required
                  rows={2}
                  placeholder="Content for Classes 9–10"
                  value={lesson910}
                  onChange={(e) => setLesson910(e.target.value)}
                />
                <Textarea
                  required
                  rows={2}
                  placeholder="Content for Classes 11–12"
                  value={lesson1112}
                  onChange={(e) => setLesson1112(e.target.value)}
                />
                <div className="space-y-1.5">
                  <label htmlFor="teacher-material-upload" className="text-xs font-medium text-muted-foreground">
                    Upload Study Material (PDF, DOCX, PPTX, TXT, PNG, JPG)
                  </label>
                  <Input
                    id="teacher-material-upload"
                    type="file"
                    accept=".pdf,.docx,.pptx,.txt,.png,.jpg,.jpeg"
                    onChange={handleMaterialUpload}
                    disabled={busy}
                  />
                </div>
                <Input
                  placeholder="Study notes filename (e.g. Activity-Sheet.txt)"
                  value={lessonAttachment}
                  onChange={(e) => setLessonAttachment(e.target.value)}
                />
                <Button type="submit" disabled={busy}>
                  {lessonMode === "edit" ? "Update Lesson" : "Publish Lesson"}
                </Button>
              </form>
            </CardContent>
          </Card>

          <div className="space-y-6">
            {/* Create Assignment */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-lg">
                  <FilePlus2 className="h-5 w-5 text-accent" />
                  Create Practical Assignment
                </CardTitle>
              </CardHeader>
              <CardContent>
                <form onSubmit={handleCreateAssignment} className="space-y-3">
                  <select
                    value={asgModId}
                    onChange={(e) => setAsgModId(e.target.value)}
                    className="flex h-10 w-full rounded-lg border border-input bg-background px-3 text-sm"
                  >
                    {modules.map((m) => (
                      <option key={m.id} value={m.id}>
                        Module {m.orderIndex}: {m.title}
                      </option>
                    ))}
                  </select>
                  <Input
                    required
                    placeholder="Assignment Title"
                    value={asgTitle}
                    onChange={(e) => setAsgTitle(e.target.value)}
                  />
                  <Textarea
                    required
                    rows={3}
                    placeholder="Instructions & activity requirements"
                    value={asgInstructions}
                    onChange={(e) => setAsgInstructions(e.target.value)}
                  />
                  <Input
                    type="number"
                    min={5}
                    max={100}
                    placeholder="Max Marks"
                    value={asgMaxMarks}
                    onChange={(e) => setAsgMaxMarks(e.target.value)}
                  />
                  <Button type="submit" disabled={busy}>
                    Create Assignment
                  </Button>
                </form>
              </CardContent>
            </Card>

            {/* Quick Quiz Builder */}
            <Card>
              <CardHeader>
                <CardTitle className="text-lg">Quick Quiz Builder</CardTitle>
              </CardHeader>
              <CardContent>
                <form onSubmit={handleCreateQuiz} className="space-y-3">
                  <select
                    value={quizModId}
                    onChange={(e) => setQuizModId(e.target.value)}
                    className="flex h-10 w-full rounded-lg border border-input bg-background px-3 text-sm"
                  >
                    {modules.map((m) => (
                      <option key={m.id} value={m.id}>
                        Module {m.orderIndex}: {m.title}
                      </option>
                    ))}
                  </select>
                  <div className="grid grid-cols-3 gap-2">
                    <Input
                      required
                      className="col-span-2"
                      placeholder="Quiz Title"
                      value={quizTitle}
                      onChange={(e) => setQuizTitle(e.target.value)}
                    />
                    <Input
                      type="number"
                      min={5}
                      max={120}
                      placeholder="Mins"
                      value={quizDuration}
                      onChange={(e) => setQuizDuration(e.target.value)}
                    />
                  </div>
                  <Input
                    required
                    placeholder="MCQ Question Prompt"
                    value={quizPrompt}
                    onChange={(e) => setQuizPrompt(e.target.value)}
                  />
                  <div className="grid grid-cols-2 gap-2">
                    <Input
                      required
                      placeholder="Correct Option"
                      value={quizOpt1}
                      onChange={(e) => setQuizOpt1(e.target.value)}
                    />
                    <Input
                      required
                      placeholder="Distractor Option"
                      value={quizOpt2}
                      onChange={(e) => setQuizOpt2(e.target.value)}
                    />
                  </div>
                  <Input
                    required
                    placeholder="Descriptive Question Prompt"
                    value={quizDescPrompt}
                    onChange={(e) => setQuizDescPrompt(e.target.value)}
                  />
                  <Button type="submit" disabled={busy}>
                    Publish Quiz
                  </Button>
                </form>
              </CardContent>
            </Card>
          </div>
        </div>
      )}
    </div>
  );
}
