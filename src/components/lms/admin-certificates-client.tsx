"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { Award, Ban, RotateCcw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { useToast } from "@/components/ui/toast";
import type { Certificate, UserProfile } from "@/types/lms";

export function AdminCertificatesClient({
  students,
  certificates,
}: {
  students: UserProfile[];
  certificates: Certificate[];
}) {
  const router = useRouter();
  const { toast } = useToast();
  const [selectedStudentId, setSelectedStudentId] = useState(students[0]?.id ?? "");
  const [busy, setBusy] = useState(false);

  const issueCertificate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedStudentId) return;
    setBusy(true);
    try {
      const res = await fetch("/api/admin/certificates", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ studentId: selectedStudentId }),
      });
      const data = await res.json();
      if (!res.ok) {
        toast({ title: data.error ?? "Failed to issue certificate", variant: "error" });
        return;
      }
      toast({ title: "Certificate issued!", variant: "success" });
      router.refresh();
    } finally {
      setBusy(false);
    }
  };

  const toggleRevoke = async (certId: string, currentlyRevoked: boolean) => {
    setBusy(true);
    try {
      const res = await fetch("/api/admin/certificates", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ certificateId: certId, revoke: !currentlyRevoked }),
      });
      if (res.ok) {
        toast({
          title: currentlyRevoked ? "Certificate restored" : "Certificate revoked",
          variant: "info",
        });
        router.refresh();
      }
    } finally {
      setBusy(false);
    }
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-lg">
          <Award className="h-5 w-5 text-secondary" />
          Administrator Certificate Management
        </CardTitle>
        <CardDescription>
          Manually issue Career Development Skills certificates or revoke/restore existing credentials.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <form onSubmit={issueCertificate} className="flex flex-wrap gap-3">
          <select
            value={selectedStudentId}
            onChange={(e) => setSelectedStudentId(e.target.value)}
            className="flex h-10 flex-1 min-w-[220px] rounded-lg border border-input bg-background px-3 text-sm"
          >
            {students.map((s) => (
              <option key={s.id} value={s.id}>
                {s.fullName} ({s.admissionOrStaffId})
              </option>
            ))}
          </select>
          <Button type="submit" disabled={busy || !selectedStudentId}>
            Issue / Restore Certificate
          </Button>
        </form>

        {certificates.length > 0 && (
          <div className="space-y-2 pt-2 border-t">
            {certificates.map((c) => {
              const revoked = Boolean(c.revokedAt);
              return (
                <div
                  key={c.id}
                  className="flex flex-wrap items-center justify-between gap-2 rounded-xl border px-3 py-2 text-xs"
                >
                  <div>
                    <span className="font-semibold">{c.studentNameSnapshot}</span> •{" "}
                    <span className="font-mono text-muted-foreground">{c.certificateCode}</span>
                  </div>
                  <Button
                    type="button"
                    size="sm"
                    variant={revoked ? "outline" : "ghost"}
                    disabled={busy}
                    onClick={() => toggleRevoke(c.id, revoked)}
                  >
                    {revoked ? (
                      <>
                        <RotateCcw className="h-3.5 w-3.5" /> Restore
                      </>
                    ) : (
                      <>
                        <Ban className="h-3.5 w-3.5 text-red-500" /> Revoke
                      </>
                    )}
                  </Button>
                </div>
              );
            })}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
