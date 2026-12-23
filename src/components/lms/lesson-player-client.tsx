"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Download,
  Video,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { useToast } from "@/components/ui/toast";
import type { CourseModule, GradeBand, Lesson } from "@/types/lms";

export function LessonPlayerClient({
  courseId,
  mod,
  lesson,
  defaultBand,
  initialCompleted,
  prevLessonId,
  nextLessonId,
}: {
  courseId: string;
  mod: CourseModule;
  lesson: Lesson;
  defaultBand: GradeBand;
  initialCompleted: boolean;
  prevLessonId?: string;
  nextLessonId?: string;
}) {
  const router = useRouter();
  const { toast } = useToast();
  const [band, setBand] = useState<GradeBand>(defaultBand);
  const [completed, setCompleted] = useState(initialCompleted);
  const [saving, setSaving] = useState(false);

  const content =
    band === "6-8"
      ? lesson.content6_8
      : band === "11-12"
      ? lesson.content11_12
      : lesson.content9_10;

  const toggleCompletion = async () => {
    setSaving(true);
    try {
      const nextState = !completed;
      const res = await fetch("/api/lessons/progress", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          lessonId: lesson.id,
          isCompleted: nextState,
          timeSpentSeconds: lesson.durationMinutes * 60,
        }),
      });
      if (!res.ok) {
        const err = await res.json();
        toast({ title: err.error ?? "Failed to update progress", variant: "error" });
        return;
      }
      setCompleted(nextState);
      toast({
        title: nextState ? "Lesson marked complete!" : "Marked as incomplete",
        description: nextState
          ? "Your progress and personal milestones have been updated."
          : undefined,
        variant: nextState ? "success" : "info",
      });
      router.refresh();
    } catch {
      toast({ title: "Network error", variant: "error" });
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link
          href={`/modules/${mod.id}`}
          className="inline-flex items-center gap-1.5 text-sm font-medium text-muted-foreground hover:text-foreground"
        >
          <ArrowLeft className="h-4 w-4" /> Back to Module {mod.orderIndex}: {mod.title}
        </Link>

        <div className="flex items-center gap-1 rounded-xl border bg-card p-1">
          {(["6-8", "9-10", "11-12"] as GradeBand[]).map((b) => (
            <button
              key={b}
              type="button"
              onClick={() => setBand(b)}
              className={`rounded-lg px-2.5 py-1 text-xs font-semibold transition-colors ${
                band === b
                  ? "bg-primary text-primary-foreground"
                  : "text-muted-foreground hover:text-foreground"
              }`}
            >
              Classes {b}
            </button>
          ))}
        </div>
      </div>

      <Card>
        <CardHeader className="space-y-3 border-b">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Badge variant="secondary">
                Module {mod.orderIndex} • Lesson {lesson.orderIndex}
              </Badge>
              <span className="text-xs text-muted-foreground">{lesson.durationMinutes} mins</span>
            </div>
            <Badge variant={completed ? "success" : "outline"}>
              {completed ? "Completed" : "Not Completed"}
            </Badge>
          </div>
          <CardTitle className="text-2xl">{lesson.title}</CardTitle>
          <CardDescription>
            Showing learning guide adapted for <strong>Classes {band}</strong>.
          </CardDescription>
        </CardHeader>

        <CardContent className="space-y-6 pt-6">
          {lesson.videoUrl ? (
            <div className="overflow-hidden rounded-xl border bg-black/5">
              <div className="flex items-center gap-2 border-b bg-muted/60 px-4 py-2 text-xs font-medium">
                <Video className="h-4 w-4 text-secondary" />
                Guided Video Lesson
              </div>
              <div className="aspect-video w-full">
                <iframe
                  src={lesson.videoUrl}
                  title={lesson.title}
                  className="h-full w-full"
                  allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                  allowFullScreen
                />
              </div>
            </div>
          ) : (
            <div className="rounded-xl border border-dashed bg-muted/30 p-4 text-xs text-muted-foreground">
              Interactive Reading & Activity Lesson — Read through the guide below and download the study worksheet.
            </div>
          )}

          <div className="prose prose-slate dark:prose-invert max-w-none space-y-4">
            {content.split("\n\n").map((para, idx) => (
              <p key={idx} className="whitespace-pre-line text-sm leading-7 text-foreground/90 sm:text-base">
                {para}
              </p>
            ))}
          </div>

          <div className="rounded-xl border bg-muted/40 p-4 space-y-2">
            <p className="text-xs font-semibold uppercase tracking-wider text-primary">
              Practical Activity ({`Classes ${band}`})
            </p>
            <p className="text-sm text-muted-foreground">{mod.practicalActivities[band]}</p>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 border-t pt-5">
            <div className="flex flex-wrap gap-2">
              {lesson.attachmentUrl && lesson.attachmentName && (
                <Button asChild variant="outline">
                  <a href={lesson.attachmentUrl} download={lesson.attachmentName}>
                    <Download className="h-4 w-4" />
                    Download Study Notes ({lesson.attachmentName})
                  </a>
                </Button>
              )}
            </div>

            <Button
              type="button"
              variant={completed ? "outline" : "accent"}
              onClick={toggleCompletion}
              disabled={saving}
            >
              <CheckCircle2 className="h-4 w-4" />
              {saving
                ? "Saving..."
                : completed
                ? "Completed (Click to Undo)"
                : "Mark Lesson Complete"}
            </Button>
          </div>
        </CardContent>
      </Card>

      <div className="flex items-center justify-between">
        {prevLessonId ? (
          <Button asChild variant="outline">
            <Link href={`/courses/${courseId}/modules/${mod.id}/lessons/${prevLessonId}`}>
              <ArrowLeft className="h-4 w-4" /> Previous Lesson
            </Link>
          </Button>
        ) : (
          <div />
        )}

        {nextLessonId ? (
          <Button asChild>
            <Link href={`/courses/${courseId}/modules/${mod.id}/lessons/${nextLessonId}`}>
              Next Lesson <ArrowRight className="h-4 w-4" />
            </Link>
          </Button>
        ) : (
          <Button asChild variant="secondary">
            <Link href={`/modules/${mod.id}`}>
              Finish & Return to Module <ArrowRight className="h-4 w-4" />
            </Link>
          </Button>
        )}
      </div>
    </div>
  );
}
