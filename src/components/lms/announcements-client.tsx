"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { Megaphone, Pin, Plus } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input, Textarea } from "@/components/ui/input";
import { useToast } from "@/components/ui/toast";
import { formatDate } from "@/lib/utils";
import type { Announcement, UserRole } from "@/types/lms";

export function AnnouncementsClient({
  announcements,
  canPublish,
}: {
  announcements: Announcement[];
  canPublish: boolean;
}) {
  const router = useRouter();
  const { toast } = useToast();
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [audienceRole, setAudienceRole] = useState<"" | UserRole>("");
  const [isPinned, setIsPinned] = useState(false);
  const [saving, setSaving] = useState(false);

  const handlePublish = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await fetch("/api/admin/announcements", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title,
          body,
          audienceRole: audienceRole || null,
          isPinned,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        toast({ title: data.error ?? "Failed to post announcement", variant: "error" });
        return;
      }
      toast({ title: "Announcement published!", variant: "success" });
      setTitle("");
      setBody("");
      setIsPinned(false);
      router.refresh();
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold sm:text-3xl">School Announcements</h1>
        <p className="text-sm text-muted-foreground">
          Official updates, workshop schedules, and academic reminders from your school.
        </p>
      </div>

      {canPublish && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-lg">
              <Plus className="h-5 w-5 text-secondary" />
              Post New Announcement
            </CardTitle>
            <CardDescription>Share updates with students or teachers in your school.</CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handlePublish} className="space-y-4">
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <label htmlFor="ann-title" className="text-sm font-medium">
                    Title
                  </label>
                  <Input
                    id="ann-title"
                    required
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    placeholder="e.g., Career Counseling Guest Session"
                  />
                </div>
                <div className="space-y-1.5">
                  <label htmlFor="ann-audience" className="text-sm font-medium">
                    Audience
                  </label>
                  <select
                    id="ann-audience"
                    value={audienceRole}
                    onChange={(e) => setAudienceRole(e.target.value as "" | UserRole)}
                    className="flex h-10 w-full rounded-lg border border-input bg-background px-3 text-sm"
                  >
                    <option value="">All School Members</option>
                    <option value="student">Students Only</option>
                    <option value="teacher">Teachers Only</option>
                  </select>
                </div>
              </div>
              <div className="space-y-1.5">
                <label htmlFor="ann-body" className="text-sm font-medium">
                  Message
                </label>
                <Textarea
                  id="ann-body"
                  required
                  rows={3}
                  value={body}
                  onChange={(e) => setBody(e.target.value)}
                  placeholder="Write clear instructions or notice details..."
                />
              </div>
              <div className="flex items-center justify-between">
                <label className="flex items-center gap-2 text-sm">
                  <input
                    type="checkbox"
                    checked={isPinned}
                    onChange={(e) => setIsPinned(e.target.checked)}
                    className="rounded border-input"
                  />
                  Pin to top
                </label>
                <Button type="submit" disabled={saving}>
                  {saving ? "Publishing..." : "Publish Announcement"}
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      )}

      <div className="space-y-4">
        {announcements.map((ann) => (
          <Card key={ann.id} className={ann.isPinned ? "border-l-4 border-l-secondary" : ""}>
            <CardHeader className="pb-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Megaphone className="h-4 w-4 text-secondary" />
                  <CardTitle className="text-lg">{ann.title}</CardTitle>
                </div>
                <div className="flex items-center gap-2">
                  {ann.isPinned && (
                    <Badge variant="secondary" className="gap-1">
                      <Pin className="h-3 w-3" /> Pinned
                    </Badge>
                  )}
                  <Badge variant="outline" className="capitalize">
                    {ann.audienceRole ?? "All"}
                  </Badge>
                </div>
              </div>
              <CardDescription>{formatDate(ann.publishedAt)}</CardDescription>
            </CardHeader>
            <CardContent className="text-sm leading-relaxed text-foreground/90">
              {ann.body}
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}
