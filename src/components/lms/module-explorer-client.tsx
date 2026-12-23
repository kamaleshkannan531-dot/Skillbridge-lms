"use client";

import React, { useState } from "react";
import Link from "next/link";
import {
  BookOpen,
  CheckCircle2,
  ClipboardCheck,
  Eye,
  FileSpreadsheet,
  Lightbulb,
  PlayCircle,
  Sparkles,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import type { Assessment, Assignment, CourseModule, GradeBand, Lesson } from "@/types/lms";

export function ModuleExplorerClient({
  courseId,
  mod,
  lessons,
  assessments,
  assignments,
  defaultBand,
  isModuleCompleted,
}: {
  courseId: string;
  mod: CourseModule;
  lessons: Array<Lesson & { isCompleted: boolean }>;
  assessments: Assessment[];
  assignments: Assignment[];
  defaultBand: GradeBand;
  isModuleCompleted: boolean;
}) {
  const [selectedBand, setSelectedBand] = useState<GradeBand>(defaultBand);
  const [revealedAnswers, setRevealedAnswers] = useState<Record<number, boolean>>({});

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      {/* Header + Grade Band Switcher */}
      <div className="rounded-2xl border bg-card p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <Badge variant={isModuleCompleted ? "success" : "secondary"}>
              Module {mod.orderIndex}
            </Badge>
            <Badge variant={isModuleCompleted ? "success" : "outline"}>
              {isModuleCompleted ? "Module Completed" : "In Progress"}
            </Badge>
          </div>
          <div className="flex items-center gap-1 rounded-xl border bg-muted/50 p-1" role="group" aria-label="Select class band">
            {(["6-8", "9-10", "11-12"] as GradeBand[]).map((band) => (
              <button
                key={band}
                type="button"
                onClick={() => setSelectedBand(band)}
                className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
                  selectedBand === band
                    ? "bg-primary text-primary-foreground shadow-sm"
                    : "text-muted-foreground hover:text-foreground"
                }`}
              >
                Classes {band}
              </button>
            ))}
          </div>
        </div>

        <div>
          <h1 className="text-2xl font-bold sm:text-3xl">{mod.title}</h1>
          <p className="mt-1.5 text-sm text-muted-foreground">{mod.summary}</p>
        </div>

        <div className="rounded-xl bg-muted/50 p-4 space-y-2">
          <p className="text-xs font-semibold uppercase tracking-wider text-primary">
            Learning Objectives
          </p>
          <ul className="space-y-1.5 text-sm">
            {mod.learningObjectives.map((obj, i) => (
              <li key={i} className="flex items-start gap-2">
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-accent" />
                <span>{obj}</span>
              </li>
            ))}
          </ul>
        </div>
      </div>

      {/* Lessons List */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-lg">
            <BookOpen className="h-5 w-5 text-secondary" />
            Lessons in This Module
          </CardTitle>
          <CardDescription>
            Read age-adapted lessons, watch guided media, and download study worksheets.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-3">
          {lessons.map((lesson) => (
            <div
              key={lesson.id}
              className="flex flex-col gap-3 rounded-xl border p-4 sm:flex-row sm:items-center sm:justify-between"
            >
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <Badge variant={lesson.isCompleted ? "success" : "outline"}>
                    Lesson {lesson.orderIndex}
                  </Badge>
                  <span className="text-xs text-muted-foreground">{lesson.durationMinutes} mins</span>
                  {lesson.isCompleted && (
                    <span className="text-xs font-medium text-accent">Completed</span>
                  )}
                </div>
                <p className="font-semibold">{lesson.title}</p>
              </div>
              <Button asChild size="sm">
                <Link href={`/courses/${courseId}/modules/${mod.id}/lessons/${lesson.id}`}>
                  <PlayCircle className="h-4 w-4" />
                  {lesson.isCompleted ? "Review Lesson" : "Start Lesson"}
                </Link>
              </Button>
            </div>
          ))}
        </CardContent>
      </Card>

      {/* Age-Differentiated Real-Life Example, Practical Activity & Study Notes */}
      <div className="grid gap-6 md:grid-cols-3">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <Sparkles className="h-4 w-4 text-secondary" />
              Real-Life Example
            </CardTitle>
            <CardDescription>Classes {selectedBand}</CardDescription>
          </CardHeader>
          <CardContent className="text-sm leading-relaxed text-muted-foreground">
            {mod.realLifeExamples[selectedBand]}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <Lightbulb className="h-4 w-4 text-amber-500" />
              Practical Activity
            </CardTitle>
            <CardDescription>Hands-on skill drill</CardDescription>
          </CardHeader>
          <CardContent className="text-sm leading-relaxed text-muted-foreground">
            {mod.practicalActivities[selectedBand]}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <BookOpen className="h-4 w-4 text-accent" />
              Study Notes
            </CardTitle>
            <CardDescription>Quick revision takeaway</CardDescription>
          </CardHeader>
          <CardContent className="text-sm leading-relaxed text-muted-foreground">
            {mod.studyNotes[selectedBand]}
          </CardContent>
        </Card>
      </div>

      {/* Practice Questions */}
      {mod.practiceQuestions.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="text-lg">Self-Check Practice Questions</CardTitle>
            <CardDescription>
              Try answering mentally or in your notebook before revealing the sample response.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            {mod.practiceQuestions.map((pq, idx) => (
              <div key={idx} className="rounded-xl border p-4 space-y-2">
                <p className="font-medium text-sm">
                  Q{idx + 1}. {pq.prompt}
                </p>
                <p className="text-xs text-muted-foreground">Hint: {pq.hint}</p>
                {revealedAnswers[idx] ? (
                  <div className="rounded-lg bg-emerald-500/10 p-3 text-xs text-emerald-800 dark:text-emerald-200">
                    <strong>Sample Answer:</strong> {pq.sampleAnswer}
                  </div>
                ) : (
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => setRevealedAnswers((prev) => ({ ...prev, [idx]: true }))}
                  >
                    <Eye className="h-3.5 w-3.5" /> Reveal Sample Answer
                  </Button>
                )}
              </div>
            ))}
          </CardContent>
        </Card>
      )}

      {/* Quizzes & Assignments */}
      <div className="grid gap-6 md:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <ClipboardCheck className="h-4 w-4 text-secondary" />
              Interactive Quiz & Assessment
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {assessments.length === 0 ? (
              <p className="text-sm text-muted-foreground">
                This module builds foundational concepts evaluated in the next milestone quiz.
              </p>
            ) : (
              assessments.map((a) => (
                <div key={a.id} className="flex items-center justify-between rounded-xl border p-3">
                  <div>
                    <p className="text-sm font-semibold">{a.title}</p>
                    <p className="text-xs text-muted-foreground">
                      {a.durationMinutes} mins • {a.totalMarks} marks • {a.maxAttempts} attempts
                    </p>
                  </div>
                  <Button asChild size="sm">
                    <Link href={`/assessments/${a.id}`}>Take Quiz</Link>
                  </Button>
                </div>
              ))
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <FileSpreadsheet className="h-4 w-4 text-accent" />
              Module Assignment
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {assignments.length === 0 ? (
              <p className="text-sm text-muted-foreground">
                Complete the practical activity above as a self-paced reflection exercise.
              </p>
            ) : (
              assignments.map((asg) => (
                <div key={asg.id} className="flex items-center justify-between rounded-xl border p-3">
                  <div>
                    <p className="text-sm font-semibold">{asg.title}</p>
                    <p className="text-xs text-muted-foreground">Max {asg.maxMarks} marks</p>
                  </div>
                  <Button asChild variant="outline" size="sm">
                    <Link href={`/assignments/${asg.id}`}>Open Assignment</Link>
                  </Button>
                </div>
              ))
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
