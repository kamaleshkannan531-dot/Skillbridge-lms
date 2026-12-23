"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { BookOpen, Save } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input, Textarea } from "@/components/ui/input";
import { useToast } from "@/components/ui/toast";
import type { CourseModule } from "@/types/lms";

export function AdminCoursesClient({ modules }: { modules: CourseModule[] }) {
  const router = useRouter();
  const { toast } = useToast();
  const [selectedId, setSelectedId] = useState(modules[0]?.id ?? "");
  const current = modules.find((m) => m.id === selectedId) ?? modules[0];

  const [title, setTitle] = useState(current?.title ?? "");
  const [summary, setSummary] = useState(current?.summary ?? "");
  const [minutes, setMinutes] = useState(String(current?.estimatedMinutes ?? 45));
  const [notes68, setNotes68] = useState(current?.studyNotes["6-8"] ?? "");
  const [notes910, setNotes910] = useState(current?.studyNotes["9-10"] ?? "");
  const [notes1112, setNotes1112] = useState(current?.studyNotes["11-12"] ?? "");
  const [saving, setSaving] = useState(false);

  const selectModule = (id: string) => {
    setSelectedId(id);
    const mod = modules.find((m) => m.id === id);
    if (mod) {
      setTitle(mod.title);
      setSummary(mod.summary);
      setMinutes(String(mod.estimatedMinutes));
      setNotes68(mod.studyNotes["6-8"]);
      setNotes910(mod.studyNotes["9-10"]);
      setNotes1112(mod.studyNotes["11-12"]);
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!current) return;
    setSaving(true);
    try {
      const res = await fetch(`/api/admin/modules/${current.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title,
          summary,
          estimatedMinutes: Number(minutes || 45),
          studyNotes: {
            "6-8": notes68,
            "9-10": notes910,
            "11-12": notes1112,
          },
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        toast({ title: data.error ?? "Failed to update module", variant: "error" });
        return;
      }
      toast({
        title: `Module ${current.orderIndex} updated!`,
        description: "Changes are live across student and teacher portals without code changes.",
        variant: "success",
      });
      router.refresh();
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="mx-auto max-w-7xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold sm:text-3xl">Course & Curriculum Management</h1>
        <p className="text-sm text-muted-foreground">
          Update any of the 15 Career Development Skills modules and age-differentiated study notes directly from the dashboard.
        </p>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <Card className="lg:col-span-1 h-fit">
          <CardHeader>
            <CardTitle className="text-base">15 CDS Modules</CardTitle>
          </CardHeader>
          <CardContent className="space-y-1.5 max-h-[540px] overflow-y-auto">
            {modules.map((m) => (
              <button
                key={m.id}
                type="button"
                onClick={() => selectModule(m.id)}
                className={`flex w-full items-center justify-between rounded-xl px-3 py-2.5 text-left text-sm transition-colors ${
                  m.id === selectedId
                    ? "bg-primary text-primary-foreground font-medium"
                    : "hover:bg-muted"
                }`}
              >
                <span className="truncate">
                  {m.orderIndex}. {m.title}
                </span>
                <Badge variant="outline" className="ml-2 shrink-0 text-[10px]">
                  {m.estimatedMinutes}m
                </Badge>
              </button>
            ))}
          </CardContent>
        </Card>

        {current && (
          <Card className="lg:col-span-2">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <BookOpen className="h-5 w-5 text-secondary" />
                Edit Module {current.orderIndex}
              </CardTitle>
              <CardDescription>
                Changes persist immediately to the database for your school.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleSave} className="space-y-4">
                <div className="grid gap-4 sm:grid-cols-3">
                  <div className="sm:col-span-2 space-y-1.5">
                    <label htmlFor="mod-title" className="text-sm font-medium">
                      Module Title
                    </label>
                    <Input
                      id="mod-title"
                      required
                      value={title}
                      onChange={(e) => setTitle(e.target.value)}
                    />
                  </div>
                  <div className="space-y-1.5">
                    <label htmlFor="mod-mins" className="text-sm font-medium">
                      Estimated Minutes
                    </label>
                    <Input
                      id="mod-mins"
                      type="number"
                      min={10}
                      max={300}
                      value={minutes}
                      onChange={(e) => setMinutes(e.target.value)}
                    />
                  </div>
                </div>

                <div className="space-y-1.5">
                  <label htmlFor="mod-summary" className="text-sm font-medium">
                    Module Summary
                  </label>
                  <Textarea
                    id="mod-summary"
                    rows={2}
                    required
                    value={summary}
                    onChange={(e) => setSummary(e.target.value)}
                  />
                </div>

                <div className="space-y-1.5">
                  <label htmlFor="notes-68" className="text-sm font-medium">
                    Study Notes (Classes 6–8)
                  </label>
                  <Textarea
                    id="notes-68"
                    rows={2}
                    required
                    value={notes68}
                    onChange={(e) => setNotes68(e.target.value)}
                  />
                </div>

                <div className="space-y-1.5">
                  <label htmlFor="notes-910" className="text-sm font-medium">
                    Study Notes (Classes 9–10)
                  </label>
                  <Textarea
                    id="notes-910"
                    rows={2}
                    required
                    value={notes910}
                    onChange={(e) => setNotes910(e.target.value)}
                  />
                </div>

                <div className="space-y-1.5">
                  <label htmlFor="notes-1112" className="text-sm font-medium">
                    Study Notes (Classes 11–12)
                  </label>
                  <Textarea
                    id="notes-1112"
                    rows={2}
                    required
                    value={notes1112}
                    onChange={(e) => setNotes1112(e.target.value)}
                  />
                </div>

                <Button type="submit" disabled={saving}>
                  <Save className="h-4 w-4" />
                  {saving ? "Saving Changes..." : "Save Module Curriculum"}
                </Button>
              </form>
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  );
}
