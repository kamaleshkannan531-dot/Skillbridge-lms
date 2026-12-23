import { describe, expect, it } from "vitest";
import { buildDemoSeedState } from "@/lib/db/demo-store";

describe("Demo Seed & 15-Module CDS Curriculum Integrity", () => {
  it("seeds 1 demo school, 1 admin, 2 teachers, 10 students, and 15 differentiated modules", () => {
    const state = buildDemoSeedState();
    expect(state.schools).toHaveLength(1);
    expect(state.profiles.filter((p) => p.role === "admin")).toHaveLength(1);
    expect(state.profiles.filter((p) => p.role === "teacher")).toHaveLength(2);
    expect(state.profiles.filter((p) => p.role === "student")).toHaveLength(10);
    expect(state.modules).toHaveLength(15);
    expect(state.lessons).toHaveLength(30);
    expect(state.assessments.length).toBeGreaterThanOrEqual(6);
    expect(state.assignments.length).toBeGreaterThanOrEqual(8);
    expect(state.announcements.length).toBeGreaterThanOrEqual(3);

    for (const mod of state.modules) {
      expect(mod.learningObjectives.length).toBeGreaterThan(0);
      expect(mod.realLifeExamples["6-8"].length).toBeGreaterThan(10);
      expect(mod.realLifeExamples["9-10"].length).toBeGreaterThan(10);
      expect(mod.realLifeExamples["11-12"].length).toBeGreaterThan(10);
      expect(mod.studyNotes["6-8"]).not.toBe(mod.studyNotes["11-12"]);
    }
  });
});
