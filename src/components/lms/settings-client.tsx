"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { Moon, ShieldCheck, Sun, Trash2 } from "lucide-react";
import { useTheme } from "@/components/providers/theme-provider";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { useToast } from "@/components/ui/toast";
import type { School, UserProfile } from "@/types/lms";

export function SettingsClient({
  user,
  school,
}: {
  user: UserProfile;
  school: School | null;
}) {
  const router = useRouter();
  const { theme, setTheme } = useTheme();
  const { toast } = useToast();

  const [schoolName, setSchoolName] = useState(school?.name ?? "");
  const [principalName, setPrincipalName] = useState(school?.principalName ?? "");
  const [retentionDays, setRetentionDays] = useState(school?.dataRetentionDays ?? 1095);
  const [requireConsent, setRequireConsent] = useState(school?.requireGuardianConsent ?? true);
  const [saving, setSaving] = useState(false);

  const handleSaveTheme = async (next: "light" | "dark") => {
    setTheme(next);
    await fetch("/api/admin/settings", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ preferredTheme: next }),
    });
    toast({ title: `Switched to ${next} mode`, variant: "info" });
  };

  const handleSchoolSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await fetch("/api/admin/settings", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          schoolName,
          principalName,
          dataRetentionDays: Number(retentionDays),
          requireGuardianConsent: requireConsent,
        }),
      });
      if (!res.ok) {
        toast({ title: "Failed to save school settings", variant: "error" });
        return;
      }
      toast({ title: "School governance settings updated", variant: "success" });
      router.refresh();
    } finally {
      setSaving(false);
    }
  };

  const handleDeletionRequest = async () => {
    const res = await fetch("/api/admin/settings", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ requestDataDeletion: true }),
    });
    if (res.ok) {
      toast({
        title: "Data deletion request logged",
        description: "Your school administrator has received this privacy request.",
        variant: "info",
      });
      router.refresh();
    }
  };

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold sm:text-3xl">Settings & Privacy Controls</h1>
        <p className="text-sm text-muted-foreground">
          Manage appearance, accessibility, and student privacy governance.
        </p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-lg">Appearance</CardTitle>
          <CardDescription>Choose light or dark mode for comfortable reading.</CardDescription>
        </CardHeader>
        <CardContent className="flex flex-wrap gap-3">
          <Button
            type="button"
            variant={theme === "light" ? "default" : "outline"}
            onClick={() => handleSaveTheme("light")}
          >
            <Sun className="h-4 w-4" /> Light Mode
          </Button>
          <Button
            type="button"
            variant={theme === "dark" ? "default" : "outline"}
            onClick={() => handleSaveTheme("dark")}
          >
            <Moon className="h-4 w-4" /> Dark Mode
          </Button>
        </CardContent>
      </Card>

      {user.role === "admin" && school && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-lg">
              <ShieldCheck className="h-5 w-5 text-accent" />
              School Governance & Data Retention
            </CardTitle>
            <CardDescription>
              Configure school identity, guardian consent enforcement, and retention windows.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSchoolSettings} className="space-y-4">
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <label htmlFor="sch-name" className="text-sm font-medium">
                    School Name
                  </label>
                  <Input
                    id="sch-name"
                    value={schoolName}
                    onChange={(e) => setSchoolName(e.target.value)}
                    required
                  />
                </div>
                <div className="space-y-1.5">
                  <label htmlFor="sch-principal" className="text-sm font-medium">
                    Principal / Authorized Signatory
                  </label>
                  <Input
                    id="sch-principal"
                    value={principalName}
                    onChange={(e) => setPrincipalName(e.target.value)}
                  />
                </div>
              </div>
              <div className="grid gap-4 sm:grid-cols-2 items-center">
                <div className="space-y-1.5">
                  <label htmlFor="sch-ret" className="text-sm font-medium">
                    Data Retention Period (Days)
                  </label>
                  <Input
                    id="sch-ret"
                    type="number"
                    min={30}
                    max={3650}
                    value={retentionDays}
                    onChange={(e) => setRetentionDays(Number(e.target.value))}
                  />
                </div>
                <label className="flex items-center gap-2 pt-4 text-sm">
                  <input
                    type="checkbox"
                    checked={requireConsent}
                    onChange={(e) => setRequireConsent(e.target.checked)}
                  />
                  Require Parent/Guardian Consent for Minor Accounts
                </label>
              </div>
              <Button type="submit" disabled={saving}>
                {saving ? "Saving..." : "Save Governance Settings"}
              </Button>
            </form>
          </CardContent>
        </Card>
      )}

      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <CardTitle className="text-lg">Data Privacy & Deletion</CardTitle>
            {user.deletionRequestedAt && (
              <Badge variant="warning">Deletion Request Pending</Badge>
            )}
          </div>
          <CardDescription>
            Submit an auditable data-deletion request to your school&apos;s data administrator.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Button
            type="button"
            variant="destructive"
            onClick={handleDeletionRequest}
            disabled={Boolean(user.deletionRequestedAt)}
          >
            <Trash2 className="h-4 w-4" />
            {user.deletionRequestedAt
              ? "Deletion Request Logged"
              : "Request Account Data Deletion"}
          </Button>
        </CardContent>
      </Card>
    </div>
  );
}
