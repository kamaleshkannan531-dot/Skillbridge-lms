import { describe, expect, it } from "vitest";
import { authenticateUser } from "@/lib/auth/session";
import { buildAttemptQuestionOrder, gradeObjectiveQuestion, sanitizeQuestionsForStudent } from "@/lib/assessment/engine";
import { readLocalDb, resetLocalDb } from "@/lib/db/demo-store";
import { getStudentDashboardData } from "@/lib/db/lms-service";

describe("End-to-End Authentication, Dashboard & Assessment Flow", () => {
  it("authenticates demo student, teacher, and admin and rejects invalid credentials", async () => {
    resetLocalDb();

    const bad = await authenticateUser("aarav.menon@skillbridge.demo", "WrongPass");
    expect(bad.success).toBe(false);

    const stu = await authenticateUser("aarav.menon@skillbridge.demo", "DemoPass@2026");
    expect(stu.success).toBe(true);
    if (stu.success) {
      expect(stu.context.user.role).toBe("student");
      const dash = await getStudentDashboardData(stu.context.user);
      expect(dash.totalModulesCount).toBe(15);
      expect(dash.overallCompletionPercentage).toBeGreaterThan(0);
    }

    const tch = await authenticateUser("teacher1@skillbridge.demo", "DemoPass@2026");
    expect(tch.success).toBe(true);
    if (tch.success) expect(tch.context.user.role).toBe("teacher");

    const adm = await authenticateUser("admin@skillbridge.demo", "DemoPass@2026");
    expect(adm.success).toBe(true);
    if (adm.success) expect(adm.context.user.role).toBe("admin");
  });

  it("executes a full assessment lifecycle from sanitized delivery to objective grading", () => {
    const db = readLocalDb();
    const assessment = db.assessments[0];
    const questions = db.questions.filter((q) => q.assessmentId === assessment.id);
    const options = db.questionOptions.filter((o) => o.schoolId === assessment.schoolId);

    const order = buildAttemptQuestionOrder(questions, assessment.randomizeQuestions);
    const studentPayload = sanitizeQuestionsForStudent(questions, options, order);

    expect(studentPayload).toHaveLength(questions.length);

    let objectiveEarned = 0;
    for (const q of questions) {
      if (q.questionType === "mcq" || q.questionType === "true_false") {
        const correctOpt = options.find((o) => o.questionId === q.id && o.isCorrect);
        const res = gradeObjectiveQuestion(q, options, {
          selectedOptionId: correctOpt?.id ?? null,
          answerText: null,
        });
        expect(res.isCorrect).toBe(true);
        objectiveEarned += res.marksAwarded;
      }
    }
    expect(objectiveEarned).toBeGreaterThan(0);
  });
});
