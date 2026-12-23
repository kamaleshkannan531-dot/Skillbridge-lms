"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { Layers, Upload, UserPlus } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input, Textarea } from "@/components/ui/input";
import { useToast } from "@/components/ui/toast";
import type { SchoolClass, Section, UserProfile } from "@/types/lms";

export function AdminUsersClient({
  profiles,
  classes,
  sections,
}: {
  profiles: UserProfile[];
  classes: SchoolClass[];
  sections: Section[];
}) {
  const router = useRouter();
  const { toast } = useToast();

  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [role, setRole] = useState<"student" | "teacher" | "admin">("student");
  const [admId, setAdmId] = useState("");
  const [classId, setClassId] = useState(classes[3]?.id ?? classes[0]?.id ?? "");
  const [extraMins, setExtraMins] = useState("0");
  const [csvText, setCsvText] = useState(
    "Full Name,Email,Admission ID,Grade,Extra Minutes\nNeha Sharma,neha.sharma@skillbridge.demo,STU-2026-099,9,0"
  );
  const [newSectionClassId, setNewSectionClassId] = useState(classes[0]?.id ?? "");
  const [newSectionName, setNewSectionName] = useState("");
  const [newSectionTeacherId, setNewSectionTeacherId] = useState("");
  const [busy, setBusy] = useState(false);

  const teachers = profiles.filter((p) => p.role === "teacher");

  const handleCreateSection = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    try {
      const res = await fetch("/api/admin/sections", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          classId: newSectionClassId,
          name: newSectionName,
          teacherId: newSectionTeacherId || null,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        toast({ title: data.error ?? "Failed to add section", variant: "error" });
        return;
      }
      toast({ title: `Section ${newSectionName} created!`, variant: "success" });
      setNewSectionName("");
      router.refresh();
    } finally {
      setBusy(false);
    }
  };

  const assignTeacherToSection = async (sectionId: string, teacherId: string) => {
    const res = await fetch("/api/admin/sections", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ sectionId, teacherId: teacherId || null }),
    });
    if (res.ok) {
      toast({ title: "Teacher assignment updated", variant: "success" });
      router.refresh();
    }
  };

  const handleCreateUser = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    try {
      const sec = sections.find((s) => s.classId === classId);
      const cls = classes.find((c) => c.id === classId);
      const res = await fetch("/api/admin/users", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          fullName,
          email,
          role,
          admissionOrStaffId: admId,
          classId: role === "student" ? classId : null,
          sectionId: role === "student" ? sec?.id ?? null : null,
          gradeBand: role === "student" ? cls?.gradeBand ?? "9-10" : null,
          accommodationExtraMinutes: Number(extraMins || 0),
          guardianConsentStatus: role === "student" ? "verified" : "not_required",
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        toast({ title: data.error ?? "Could not create user", variant: "error" });
        return;
      }
      toast({ title: `Account created for ${data.user.fullName}`, variant: "success" });
      setFullName("");
      setEmail("");
      setAdmId("");
      router.refresh();
    } finally {
      setBusy(false);
    }
  };

  const handleCsvImport = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    try {
      const res = await fetch("/api/admin/users/import", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ csvText }),
      });
      const data = await res.json();
      if (!res.ok) {
        toast({ title: data.error ?? "Import failed", variant: "error" });
        return;
      }
      toast({
        title: `Imported ${data.importedCount} student(s)`,
        description: data.errors?.length ? data.errors[0] : "Students enrolled in CDS-101.",
        variant: data.importedCount > 0 ? "success" : "info",
      });
      router.refresh();
    } finally {
      setBusy(false);
    }
  };

  const toggleUserActive = async (user: UserProfile) => {
    const res = await fetch("/api/admin/users", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ userId: user.id, isActive: !user.isActive }),
    });
    if (res.ok) {
      toast({
        title: user.isActive ? "Account deactivated" : "Account activated",
        variant: "info",
      });
      router.refresh();
    }
  };

  const verifyConsent = async (user: UserProfile) => {
    const res = await fetch("/api/admin/users", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ userId: user.id, guardianConsentStatus: "verified" }),
    });
    if (res.ok) {
      toast({ title: "Guardian consent marked verified", variant: "success" });
      router.refresh();
    }
  };

  return (
    <div className="mx-auto max-w-7xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold sm:text-3xl">User & Account Management</h1>
        <p className="text-sm text-muted-foreground">
          Create school-managed student, teacher, and administrator accounts or bulk-import students via CSV.
        </p>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        {/* Individual Creation */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-lg">
              <UserPlus className="h-5 w-5 text-secondary" />
              Create Individual Account
            </CardTitle>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleCreateUser} className="space-y-3">
              <div className="grid gap-3 sm:grid-cols-2">
                <Input
                  required
                  placeholder="Full Name"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                />
                <Input
                  required
                  type="email"
                  placeholder="School Email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                />
              </div>
              <div className="grid gap-3 sm:grid-cols-3">
                <select
                  value={role}
                  onChange={(e) => setRole(e.target.value as "student" | "teacher" | "admin")}
                  className="flex h-10 rounded-lg border border-input bg-background px-3 text-sm"
                >
                  <option value="student">Student</option>
                  <option value="teacher">Teacher</option>
                  <option value="admin">Administrator</option>
                </select>
                <Input
                  required
                  placeholder="Admission / Staff ID"
                  value={admId}
                  onChange={(e) => setAdmId(e.target.value)}
                />
                <Input
                  type="number"
                  min={0}
                  max={180}
                  placeholder="Extra Mins"
                  title="Assessment extra time accommodation (minutes)"
                  value={extraMins}
                  onChange={(e) => setExtraMins(e.target.value)}
                />
              </div>
              {role === "student" && (
                <select
                  value={classId}
                  onChange={(e) => setClassId(e.target.value)}
                  className="flex h-10 w-full rounded-lg border border-input bg-background px-3 text-sm"
                >
                  {classes.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name} (Classes {c.gradeBand})
                    </option>
                  ))}
                </select>
              )}
              <Button type="submit" disabled={busy}>
                Create Account
              </Button>
            </form>
          </CardContent>
        </Card>

        {/* CSV Import */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-lg">
              <Upload className="h-5 w-5 text-accent" />
              Bulk CSV Student Import
            </CardTitle>
            <CardDescription>
              Format: Full Name, Email, Admission ID, Grade (6–12), Extra Accommodation Minutes
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleCsvImport} className="space-y-3">
              <Textarea
                rows={5}
                value={csvText}
                onChange={(e) => setCsvText(e.target.value)}
                className="font-mono text-xs"
              />
              <Button type="submit" variant="accent" disabled={busy}>
                Import Students from CSV
              </Button>
            </form>
          </CardContent>
        </Card>
      </div>

      {/* Classes, Sections & Teacher Assignment */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-lg">
            <Layers className="h-5 w-5 text-primary" />
            Classes, Sections & Teacher Assignment
          </CardTitle>
          <CardDescription>
            Create sections for Classes 6–12 and assign educators to each section.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <form onSubmit={handleCreateSection} className="grid gap-3 sm:grid-cols-4">
            <select
              value={newSectionClassId}
              onChange={(e) => setNewSectionClassId(e.target.value)}
              className="flex h-10 rounded-lg border border-input bg-background px-3 text-sm"
            >
              {classes.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
            <Input
              required
              placeholder="Section (e.g., Section B)"
              value={newSectionName}
              onChange={(e) => setNewSectionName(e.target.value)}
            />
            <select
              value={newSectionTeacherId}
              onChange={(e) => setNewSectionTeacherId(e.target.value)}
              className="flex h-10 rounded-lg border border-input bg-background px-3 text-sm"
            >
              <option value="">Unassigned Teacher</option>
              {teachers.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.fullName}
                </option>
              ))}
            </select>
            <Button type="submit" disabled={busy}>
              Add Section
            </Button>
          </form>

          <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
            {sections.map((sec) => {
              const cls = classes.find((c) => c.id === sec.classId);
              return (
                <div key={sec.id} className="flex items-center justify-between gap-2 rounded-xl border p-3 text-xs">
                  <div>
                    <p className="font-semibold">
                      {cls?.name} • {sec.name}
                    </p>
                    <p className="text-muted-foreground">Classes {cls?.gradeBand}</p>
                  </div>
                  <select
                    aria-label={`Assign teacher to ${cls?.name} ${sec.name}`}
                    value={sec.teacherId ?? ""}
                    onChange={(e) => assignTeacherToSection(sec.id, e.target.value)}
                    className="h-8 max-w-[140px] rounded-md border border-input bg-background px-2 text-xs"
                  >
                    <option value="">Unassigned</option>
                    {teachers.map((t) => (
                      <option key={t.id} value={t.id}>
                        {t.fullName}
                      </option>
                    ))}
                  </select>
                </div>
              );
            })}
          </div>
        </CardContent>
      </Card>

      {/* Directory Table */}
      <Card>
        <CardHeader>
          <CardTitle>School User Directory ({profiles.length})</CardTitle>
        </CardHeader>
        <CardContent className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b text-xs uppercase text-muted-foreground">
                <th className="py-3 pr-4">Name</th>
                <th className="py-3 pr-4">Role</th>
                <th className="py-3 pr-4">ID / Band</th>
                <th className="py-3 pr-4">Consent</th>
                <th className="py-3 pr-4">Status</th>
                <th className="py-3">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y">
              {profiles.map((p) => (
                <tr key={p.id}>
                  <td className="py-3 pr-4">
                    <p className="font-medium">{p.fullName}</p>
                    <p className="text-xs text-muted-foreground">{p.email}</p>
                  </td>
                  <td className="py-3 pr-4">
                    <Badge variant="outline" className="capitalize">
                      {p.role}
                    </Badge>
                  </td>
                  <td className="py-3 pr-4 text-xs">
                    <span className="font-mono">{p.admissionOrStaffId}</span>
                    {p.gradeBand && <span className="block text-muted-foreground">Classes {p.gradeBand}</span>}
                    {p.accommodationExtraMinutes > 0 && (
                      <span className="block text-accent">+{p.accommodationExtraMinutes}m accommodation</span>
                    )}
                  </td>
                  <td className="py-3 pr-4">
                    <Badge
                      variant={
                        p.guardianConsentStatus === "verified"
                          ? "success"
                          : p.guardianConsentStatus === "pending"
                          ? "warning"
                          : "outline"
                      }
                    >
                      {p.guardianConsentStatus.replace("_", " ")}
                    </Badge>
                  </td>
                  <td className="py-3 pr-4">
                    <Badge variant={p.isActive ? "success" : "destructive"}>
                      {p.isActive ? "Active" : "Inactive"}
                    </Badge>
                  </td>
                  <td className="py-3 space-x-2">
                    {p.guardianConsentStatus === "pending" && (
                      <Button size="sm" variant="outline" onClick={() => verifyConsent(p)}>
                        Verify Consent
                      </Button>
                    )}
                    <Button size="sm" variant="ghost" onClick={() => toggleUserActive(p)}>
                      {p.isActive ? "Deactivate" : "Activate"}
                    </Button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </CardContent>
      </Card>
    </div>
  );
}
