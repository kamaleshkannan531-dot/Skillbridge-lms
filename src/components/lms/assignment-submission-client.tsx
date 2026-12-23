"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, CheckCircle2, Paperclip, Send } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input, Textarea } from "@/components/ui/input";
import { useToast } from "@/components/ui/toast";
import { formatDate } from "@/lib/utils";
import type { Assignment, Submission } from "@/types/lms";

export function AssignmentSubmissionClient({
  assignment,
  existingSubmission,
}: {
  assignment: Assignment;
  existingSubmission: Submission | null;
}) {
  const router = useRouter();
  const { toast } = useToast();
  const [text, setText] = useState(existingSubmission?.submissionText ?? "");
  const [attachmentName, setAttachmentName] = useState(
    existingSubmission?.attachmentName ?? ""
  );
  const [attachmentUrl, setAttachmentUrl] = useState(
    existingSubmission?.attachmentUrl ?? ""
  );
  const [uploading, setUploading] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 10 * 1024 * 1024) {
      toast({ title: "File must be under 10 MB", variant: "error" });
      return;
    }

    setUploading(true);
    try {
      const formData = new FormData();
      formData.append("file", file);
      formData.append("bucket", "assignment-submissions");
      const res = await fetch("/api/upload", { method: "POST", body: formData });
      const data = await res.json();
      if (!res.ok) {
        toast({ title: data.error ?? "Upload failed", variant: "error" });
        return;
      }
      setAttachmentName(data.fileName);
      setAttachmentUrl(data.attachmentUrl ?? "");
      toast({
        title: "Attachment uploaded",
        description: `${data.fileName} ready to include with your submission.`,
        variant: "info",
      });
    } catch {
      toast({ title: "Upload error", variant: "error" });
    } finally {
      setUploading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const res = await fetch("/api/assignments/submit", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          assignmentId: assignment.id,
          submissionText: text,
          attachmentName: attachmentName || null,
          attachmentUrl: attachmentUrl || null,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        toast({ title: data.error ?? "Submission failed", variant: "error" });
        return;
      }
      toast({
        title: "Assignment submitted!",
        description: "Your teacher will review and share personalized feedback.",
        variant: "success",
      });
      router.refresh();
    } catch {
      toast({ title: "Network error", variant: "error" });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <Link
        href="/assignments"
        className="inline-flex items-center gap-1.5 text-sm font-medium text-muted-foreground hover:text-foreground"
      >
        <ArrowLeft className="h-4 w-4" /> Back to Assignments
      </Link>

      <Card>
        <CardHeader className="space-y-2 border-b">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <Badge variant="secondary">Max {assignment.maxMarks} marks</Badge>
            <span className="text-xs text-muted-foreground">
              Due: {formatDate(assignment.dueDate)}
            </span>
          </div>
          <CardTitle className="text-2xl">{assignment.title}</CardTitle>
          <CardDescription className="whitespace-pre-line text-sm leading-relaxed text-foreground/85">
            {assignment.instructions}
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-6 pt-6">
          {assignment.rubric && (
            <div className="rounded-xl bg-muted/50 p-4 text-xs text-muted-foreground">
              <strong className="text-foreground">Evaluation Rubric:</strong> {assignment.rubric}
            </div>
          )}

          {existingSubmission?.status === "graded" && (
            <div className="rounded-xl border border-emerald-500/40 bg-emerald-500/10 p-4 space-y-1.5">
              <div className="flex items-center justify-between">
                <span className="flex items-center gap-1.5 text-sm font-bold text-emerald-700 dark:text-emerald-300">
                  <CheckCircle2 className="h-4 w-4" /> Evaluated by Teacher
                </span>
                <Badge variant="success">
                  {existingSubmission.score}/{assignment.maxMarks}
                </Badge>
              </div>
              {existingSubmission.teacherFeedback && (
                <p className="text-sm text-foreground/90">{existingSubmission.teacherFeedback}</p>
              )}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-1.5">
              <label htmlFor="submission-text" className="text-sm font-medium">
                Your Written Response / Reflection
              </label>
              <Textarea
                id="submission-text"
                rows={7}
                required
                minLength={10}
                value={text}
                onChange={(e) => setText(e.target.value)}
                placeholder="Write your practical response, reflection, or activity notes here..."
              />
            </div>

            <div className="space-y-1.5">
              <label htmlFor="submission-file" className="text-sm font-medium flex items-center gap-1.5">
                <Paperclip className="h-4 w-4 text-muted-foreground" />
                Optional Worksheet Attachment (PDF, DOCX, TXT, PNG, JPG — max 10 MB)
              </label>
              <Input
                id="submission-file"
                type="file"
                accept=".pdf,.docx,.txt,.png,.jpg,.jpeg"
                onChange={handleFileChange}
                disabled={uploading}
              />
              {uploading && <p className="text-xs text-muted-foreground">Uploading file...</p>}
              {attachmentName && (
                <p className="text-xs text-secondary">Attached: {attachmentName}</p>
              )}
            </div>

            <Button type="submit" size="lg" disabled={submitting || uploading}>
              <Send className="h-4 w-4" />
              {submitting
                ? "Submitting..."
                : existingSubmission
                ? "Update Submission"
                : "Submit Assignment"}
            </Button>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
