import fs from "fs";
import path from "path";
import { describe, expect, it } from "vitest";
import { assertSameSchool, requireRoleResponse } from "@/lib/auth/session";
import { hashPassword, signSessionToken, verifyPassword, verifySessionToken } from "@/lib/security/password";
import { checkRateLimit, resetRateLimitBuckets } from "@/lib/security/rate-limit";

describe("Security, RBAC & Multi-School Isolation", () => {
  it("hashes and verifies passwords with scrypt and rejects wrong passwords", () => {
    const hash = hashPassword("DemoPass@2026");
    expect(hash).toContain(":");
    expect(verifyPassword("DemoPass@2026", hash)).toBe(true);
    expect(verifyPassword("WrongPass!", hash)).toBe(false);
  });

  it("signs and verifies session tokens and rejects tampered payloads", () => {
    const token = signSessionToken({ userId: "u1", schoolId: "s1", role: "student" });
    const verified = verifySessionToken(token);
    expect(verified?.userId).toBe("u1");
    expect(verified?.role).toBe("student");

    const tampered = `${token.split(".")[0]}.tamperedSignature`;
    expect(verifySessionToken(tampered)).toBeNull();
  });

  it("enforces role-based authorization and school isolation", () => {
    expect(requireRoleResponse(null, ["student"])?.status).toBe(401);

    const studentCtx = {
      mode: "demo" as const,
      schoolName: "School A",
      user: {
        id: "stu-1",
        schoolId: "sch-A",
        role: "student" as const,
        fullName: "Test Student",
        email: "stu@a.edu",
        admissionOrStaffId: "STU-1",
        accommodationExtraMinutes: 0,
        guardianConsentStatus: "verified" as const,
        preferredTheme: "light" as const,
        isActive: true,
        createdAt: new Date().toISOString(),
      },
    };

    expect(requireRoleResponse(studentCtx, ["admin"])?.status).toBe(403);
    expect(requireRoleResponse(studentCtx, ["teacher"])?.status).toBe(403);
    expect(requireRoleResponse(studentCtx, ["student"])).toBeNull();

    expect(assertSameSchool("sch-A", "sch-A")).toBe(true);
    expect(assertSameSchool("sch-A", "sch-B")).toBe(false);
  });

  it("enforces rate limiting on sensitive endpoints", () => {
    resetRateLimitBuckets();
    for (let i = 0; i < 3; i += 1) {
      expect(checkRateLimit("login:127.0.0.1", 3, 60_000).allowed).toBe(true);
    }
    const blocked = checkRateLimit("login:127.0.0.1", 3, 60_000);
    expect(blocked.allowed).toBe(false);
    expect(blocked.retryAfterSeconds).toBeGreaterThan(0);
  });

  it("verifies Supabase RLS migration enables row level security across all 22 tables", () => {
    const rlsSql = fs.readFileSync(
      path.join(process.cwd(), "supabase/migrations/0002_rls_policies.sql"),
      "utf8"
    );
    const requiredTables = [
      "schools",
      "classes",
      "sections",
      "profiles",
      "courses",
      "enrollments",
      "modules",
      "lessons",
      "lesson_progress",
      "assessments",
      "questions",
      "question_options",
      "assessment_attempts",
      "student_answers",
      "assignments",
      "submissions",
      "grades",
      "announcements",
      "certificates",
      "achievements",
      "student_achievements",
      "audit_logs",
    ];
    for (const tbl of requiredTables) {
      expect(rlsSql).toContain(`alter table public.${tbl} enable row level security;`);
    }
  });
});
