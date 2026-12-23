import crypto from "crypto";
import { gradeObjectiveQuestion } from "@/lib/assessment/engine";
import { readLocalDb, writeLocalDb } from "@/lib/db/demo-store";
import { evaluateStudentMilestones } from "@/lib/db/lms-service";
import { loadSchoolSnapshot, isSupabaseDbEnabled } from "@/lib/db/repository";
import { createSupabaseAdminClient } from "@/lib/supabase/server";
import type { AssessmentAttempt, UserProfile } from "@/types/lms";

export async function submitAttemptAndGradeObjectiveInDb(
  user: UserProfile,
  assessmentId: string,
  attemptId: string
): Promise<{
  attempt: AssessmentAttempt;
  reviewItems: Array<{
    questionId: string;
    questionType: string;
    prompt: string;
    marks: number;
    marksAwarded: number;
    isCorrect: boolean | null;
    studentSelectedOptionId: string | null;
    studentAnswerText: string;
    correctAnswerText: string | null;
    explanation: string;
    teacherComment: string | null;
    options: Array<{ id: string; optionText: string; isCorrect: boolean }>;
  }>;
} | null> {
  const snapshot = await loadSchoolSnapshot(user.schoolId);
  const assessment = snapshot.assessments.find(
    (a) => a.id === assessmentId && a.schoolId === user.schoolId
  );
  const attempt = snapshot.attempts.find(
    (at) =>
      at.id === attemptId &&
      at.assessmentId === assessmentId &&
      at.studentId === user.id &&
      at.schoolId === user.schoolId
  );
  if (!assessment || !attempt) return null;

  const questions = snapshot.questions.filter((q) => q.assessmentId === assessment.id);
  const options = snapshot.questionOptions.filter((o) => o.schoolId === user.schoolId);
  const maxScore = questions.reduce((sum, q) => sum + q.marks, 0);

  if (attempt.status === "in_progress") {
    const nowIso = new Date().toISOString();
    let objectiveScore = 0;
    let requiresTeacherReview = false;

    const existingAnswers = snapshot.studentAnswers.filter((sa) => sa.attemptId === attempt.id);
    const updatedAnswers: Array<{
      questionId: string;
      selectedOptionId: string | null;
      answerText: string | null;
      isCorrect: boolean | null;
      marksAwarded: number;
    }> = [];

    for (const q of questions) {
      const ans = existingAnswers.find((sa) => sa.questionId === q.id);
      const graded = gradeObjectiveQuestion(q, options, ans);
      if (graded.requiresManualReview) {
        requiresTeacherReview = true;
      } else {
        objectiveScore += graded.marksAwarded;
      }
      updatedAnswers.push({
        questionId: q.id,
        selectedOptionId: ans?.selectedOptionId ?? null,
        answerText: ans?.answerText ?? null,
        isCorrect: graded.isCorrect,
        marksAwarded: graded.marksAwarded,
      });
    }

    const totalScore = objectiveScore + attempt.descriptiveScore;
    const percentage = maxScore > 0 ? Math.round((totalScore / maxScore) * 100) : 0;
    const passed = !requiresTeacherReview && totalScore >= assessment.passingMarks;
    const status = requiresTeacherReview ? "submitted" : "graded";

    if (isSupabaseDbEnabled()) {
      const supabase = createSupabaseAdminClient();
      for (const ua of updatedAnswers) {
        await supabase.from("student_answers").upsert(
          {
            school_id: user.schoolId,
            attempt_id: attempt.id,
            question_id: ua.questionId,
            selected_option_id: ua.selectedOptionId,
            answer_text: ua.answerText,
            is_correct: ua.isCorrect,
            marks_awarded: ua.marksAwarded,
            saved_at: nowIso,
          },
          { onConflict: "attempt_id,question_id" }
        );
      }

      await supabase
        .from("assessment_attempts")
        .update({
          objective_score: objectiveScore,
          total_score: totalScore,
          max_score: maxScore,
          percentage,
          passed,
          status,
          submitted_at: nowIso,
          graded_at: requiresTeacherReview ? null : nowIso,
        })
        .eq("id", attempt.id);

      const existingGrade = snapshot.grades.find(
        (g) =>
          g.studentId === user.id &&
          g.sourceType === "assessment" &&
          g.sourceId === assessment.id
      );

      if (!existingGrade || totalScore >= existingGrade.score) {
        await supabase.from("grades").upsert(
          {
            school_id: user.schoolId,
            student_id: user.id,
            course_id: assessment.courseId,
            module_id: assessment.moduleId,
            source_type: "assessment",
            source_id: assessment.id,
            title: assessment.title,
            score: totalScore,
            max_score: maxScore,
            percentage,
            feedback: requiresTeacherReview
              ? "Objective questions auto-graded; descriptive response awaiting teacher evaluation."
              : "Auto-graded upon submission.",
            graded_at: nowIso,
          },
          { onConflict: "student_id,source_type,source_id" }
        );
      }
    } else {
      const db = readLocalDb();
      const dbAttempt = db.attempts.find((at) => at.id === attempt.id)!;
      for (const ua of updatedAnswers) {
        const existingAns = db.studentAnswers.find(
          (sa) => sa.attemptId === attempt.id && sa.questionId === ua.questionId
        );
        if (existingAns) {
          existingAns.isCorrect = ua.isCorrect;
          existingAns.marksAwarded = ua.marksAwarded;
        } else {
          db.studentAnswers.push({
            id: `sa-${crypto.randomUUID()}`,
            schoolId: user.schoolId,
            attemptId: attempt.id,
            questionId: ua.questionId,
            selectedOptionId: ua.selectedOptionId,
            answerText: ua.answerText,
            isCorrect: ua.isCorrect,
            marksAwarded: ua.marksAwarded,
            savedAt: nowIso,
          });
        }
      }

      dbAttempt.objectiveScore = objectiveScore;
      dbAttempt.totalScore = totalScore;
      dbAttempt.maxScore = maxScore;
      dbAttempt.percentage = percentage;
      dbAttempt.passed = passed;
      dbAttempt.status = status;
      dbAttempt.submittedAt = nowIso;
      if (!requiresTeacherReview) dbAttempt.gradedAt = nowIso;

      const existingGrade = db.grades.find(
        (g) =>
          g.studentId === user.id &&
          g.sourceType === "assessment" &&
          g.sourceId === assessment.id
      );
      if (existingGrade) {
        if (totalScore >= existingGrade.score) {
          existingGrade.score = totalScore;
          existingGrade.maxScore = maxScore;
          existingGrade.percentage = percentage;
          existingGrade.gradedAt = nowIso;
        }
      } else {
        db.grades.push({
          id: `grd-${crypto.randomUUID()}`,
          schoolId: user.schoolId,
          studentId: user.id,
          courseId: assessment.courseId,
          moduleId: assessment.moduleId,
          sourceType: "assessment",
          sourceId: assessment.id,
          title: assessment.title,
          score: totalScore,
          maxScore,
          percentage,
          feedback: requiresTeacherReview
            ? "Objective questions auto-graded; descriptive response awaiting teacher evaluation."
            : "Auto-graded upon submission.",
          gradedAt: nowIso,
        });
      }
      writeLocalDb(db);
    }

    await evaluateStudentMilestones(user.id, user.schoolId);
  }

  const latest = await loadSchoolSnapshot(user.schoolId);
  const finalAttempt = latest.attempts.find((at) => at.id === attempt.id)!;
  const answers = latest.studentAnswers.filter((sa) => sa.attemptId === attempt.id);

  const reviewItems = finalAttempt.questionOrder
    .map((qId) => questions.find((q) => q.id === qId))
    .filter((q): q is NonNullable<typeof q> => Boolean(q))
    .map((q) => {
      const ans = answers.find((a) => a.questionId === q.id);
      const qOpts = options
        .filter((o) => o.questionId === q.id)
        .sort((a, b) => a.orderIndex - b.orderIndex);
      return {
        questionId: q.id,
        questionType: q.questionType,
        prompt: q.prompt,
        marks: q.marks,
        marksAwarded: ans?.marksAwarded ?? 0,
        isCorrect: ans?.isCorrect ?? null,
        studentSelectedOptionId: ans?.selectedOptionId ?? null,
        studentAnswerText: ans?.answerText ?? "",
        correctAnswerText: q.correctAnswerText ?? null,
        explanation: q.explanation ?? "",
        teacherComment: ans?.teacherComment ?? null,
        options: qOpts.map((o) => ({
          id: o.id,
          optionText: o.optionText,
          isCorrect: o.isCorrect,
        })),
      };
    });

  return { attempt: finalAttempt, reviewItems };
}

export async function gradeAttemptInDb(
  teacher: UserProfile,
  attemptId: string,
  teacherFeedback: string | undefined,
  questionGrades: Array<{ questionId: string; marksAwarded: number; teacherComment?: string }>
): Promise<AssessmentAttempt | null> {
  const snapshot = await loadSchoolSnapshot(teacher.schoolId);
  const attempt = snapshot.attempts.find(
    (at) => at.id === attemptId && at.schoolId === teacher.schoolId
  );
  if (!attempt) return null;

  const assessment = snapshot.assessments.find((a) => a.id === attempt.assessmentId);
  const questions = snapshot.questions.filter((q) => q.assessmentId === attempt.assessmentId);
  const answers = snapshot.studentAnswers.filter((sa) => sa.attemptId === attempt.id);
  const now = new Date().toISOString();

  let descriptiveScore = 0;
  const answerScoreMap = new Map<string, number>(
    answers.map((a) => [a.questionId, a.marksAwarded])
  );

  for (const qg of questionGrades) {
    const q = questions.find((item) => item.id === qg.questionId);
    if (!q) continue;
    const bounded = Math.min(q.marks, Math.max(0, qg.marksAwarded));
    answerScoreMap.set(q.id, bounded);
    if (q.questionType === "descriptive" || q.questionType === "short_answer") {
      descriptiveScore += bounded;
    }
  }

  let totalScore = 0;
  Array.from(answerScoreMap.values()).forEach((val) => {
    totalScore += val;
  });
  const maxScore = attempt.maxScore || questions.reduce((sum, q) => sum + q.marks, 0);
  const percentage = maxScore > 0 ? Math.round((totalScore / maxScore) * 100) : 0;
  const passed = assessment ? totalScore >= assessment.passingMarks : percentage >= 60;
  const feedback = teacherFeedback ?? "Evaluated by teacher.";

  if (isSupabaseDbEnabled()) {
    const supabase = createSupabaseAdminClient();
    for (const qg of questionGrades) {
      const q = questions.find((item) => item.id === qg.questionId);
      if (!q) continue;
      const bounded = Math.min(q.marks, Math.max(0, qg.marksAwarded));
      await supabase
        .from("student_answers")
        .update({
          marks_awarded: bounded,
          teacher_comment: qg.teacherComment ?? null,
          is_correct: bounded >= q.marks * 0.5,
        })
        .eq("attempt_id", attempt.id)
        .eq("question_id", q.id);
    }

    await supabase
      .from("assessment_attempts")
      .update({
        descriptive_score: descriptiveScore,
        total_score: totalScore,
        percentage,
        passed,
        status: "graded",
        teacher_feedback: feedback,
        graded_by: teacher.id,
        graded_at: now,
      })
      .eq("id", attempt.id);

    if (assessment) {
      await supabase.from("grades").upsert(
        {
          school_id: teacher.schoolId,
          student_id: attempt.studentId,
          course_id: assessment.courseId,
          module_id: assessment.moduleId,
          source_type: "assessment",
          source_id: assessment.id,
          title: assessment.title,
          score: totalScore,
          max_score: maxScore,
          percentage,
          feedback,
          graded_by: teacher.id,
          graded_at: now,
        },
        { onConflict: "student_id,source_type,source_id" }
      );
    }

    await evaluateStudentMilestones(attempt.studentId, attempt.schoolId);
    return {
      ...attempt,
      descriptiveScore,
      totalScore,
      percentage,
      passed,
      status: "graded",
      teacherFeedback: feedback,
      gradedBy: teacher.id,
      gradedAt: now,
    };
  }

  const db = readLocalDb();
  const dbAttempt = db.attempts.find((at) => at.id === attempt.id)!;
  for (const qg of questionGrades) {
    const q = questions.find((item) => item.id === qg.questionId);
    if (!q) continue;
    const bounded = Math.min(q.marks, Math.max(0, qg.marksAwarded));
    const ans = db.studentAnswers.find(
      (sa) => sa.attemptId === attempt.id && sa.questionId === q.id
    );
    if (ans) {
      ans.marksAwarded = bounded;
      ans.teacherComment = qg.teacherComment ?? null;
      ans.isCorrect = bounded >= q.marks * 0.5;
    }
  }
  dbAttempt.descriptiveScore = descriptiveScore;
  dbAttempt.totalScore = totalScore;
  dbAttempt.percentage = percentage;
  dbAttempt.passed = passed;
  dbAttempt.status = "graded";
  dbAttempt.teacherFeedback = feedback;
  dbAttempt.gradedBy = teacher.id;
  dbAttempt.gradedAt = now;

  const existingGrade = db.grades.find(
    (g) =>
      g.studentId === attempt.studentId &&
      g.sourceType === "assessment" &&
      g.sourceId === attempt.assessmentId
  );
  if (existingGrade) {
    existingGrade.score = totalScore;
    existingGrade.maxScore = maxScore;
    existingGrade.percentage = percentage;
    existingGrade.feedback = feedback;
    existingGrade.gradedBy = teacher.id;
    existingGrade.gradedAt = now;
  }

  writeLocalDb(db);
  await evaluateStudentMilestones(attempt.studentId, attempt.schoolId);
  return dbAttempt;
}

export async function updateUserInDb(
  actor: UserProfile,
  input: {
    userId: string;
    isActive?: boolean;
    accommodationExtraMinutes?: number;
    guardianConsentStatus?: "pending" | "verified" | "not_required";
    sectionId?: string | null;
  }
): Promise<boolean> {
  if (isSupabaseDbEnabled()) {
    const supabase = createSupabaseAdminClient();
    const updatePayload: Record<string, unknown> = {};
    if (typeof input.isActive === "boolean") updatePayload.is_active = input.isActive;
    if (typeof input.accommodationExtraMinutes === "number") {
      updatePayload.accommodation_extra_minutes = Math.max(
        0,
        Math.min(180, input.accommodationExtraMinutes)
      );
    }
    if (input.guardianConsentStatus) {
      updatePayload.guardian_consent_status = input.guardianConsentStatus;
      if (input.guardianConsentStatus === "verified") {
        updatePayload.guardian_consent_at = new Date().toISOString();
      }
    }
    if (input.sectionId !== undefined) updatePayload.section_id = input.sectionId;

    const { data } = await supabase
      .from("profiles")
      .update(updatePayload)
      .eq("id", input.userId)
      .eq("school_id", actor.schoolId)
      .select("id")
      .single();

    if (!data) return false;

    await supabase.from("audit_logs").insert({
      school_id: actor.schoolId,
      actor_id: actor.id,
      actor_role: actor.role,
      action: "UPDATE_USER",
      entity_type: "profile",
      entity_id: data.id,
      metadata: updatePayload,
    });
    return true;
  }

  const db = readLocalDb();
  const target = db.profiles.find(
    (p) => p.id === input.userId && p.schoolId === actor.schoolId
  );
  if (!target) return false;

  if (typeof input.isActive === "boolean") target.isActive = input.isActive;
  if (typeof input.accommodationExtraMinutes === "number") {
    target.accommodationExtraMinutes = Math.max(0, Math.min(180, input.accommodationExtraMinutes));
  }
  if (input.guardianConsentStatus) {
    target.guardianConsentStatus = input.guardianConsentStatus;
    if (input.guardianConsentStatus === "verified") {
      target.guardianConsentAt = new Date().toISOString();
    }
  }
  if (input.sectionId !== undefined) target.sectionId = input.sectionId;

  db.auditLogs.unshift({
    id: `audit-${Date.now()}`,
    schoolId: actor.schoolId,
    actorId: actor.id,
    actorRole: actor.role,
    action: "UPDATE_USER",
    entityType: "profile",
    entityId: target.id,
    metadata: {
      isActive: target.isActive,
      accommodationExtraMinutes: target.accommodationExtraMinutes,
      guardianConsentStatus: target.guardianConsentStatus,
    },
    createdAt: new Date().toISOString(),
  });
  writeLocalDb(db);
  return true;
}

export async function updateSettingsInDb(
  actor: UserProfile,
  body: {
    preferredTheme?: "light" | "dark" | "system";
    requestDataDeletion?: boolean;
    schoolName?: string;
    principalName?: string;
    dataRetentionDays?: number;
    requireGuardianConsent?: boolean;
  }
): Promise<boolean> {
  if (isSupabaseDbEnabled()) {
    const supabase = createSupabaseAdminClient();
    const profPatch: Record<string, unknown> = {};
    if (body.preferredTheme && ["light", "dark", "system"].includes(body.preferredTheme)) {
      profPatch.preferred_theme = body.preferredTheme;
    }
    if (body.requestDataDeletion) {
      profPatch.deletion_requested_at = new Date().toISOString();
    }
    if (Object.keys(profPatch).length > 0) {
      await supabase.from("profiles").update(profPatch).eq("id", actor.id);
    }
    if (body.requestDataDeletion) {
      await supabase.from("audit_logs").insert({
        school_id: actor.schoolId,
        actor_id: actor.id,
        actor_role: actor.role,
        action: "DATA_DELETION_REQUESTED",
        entity_type: "profile",
        entity_id: actor.id,
        metadata: { requestedAt: profPatch.deletion_requested_at },
      });
    }
    if (actor.role === "admin") {
      const schPatch: Record<string, unknown> = {};
      if (body.schoolName && body.schoolName.trim().length >= 3) {
        schPatch.name = body.schoolName.trim();
      }
      if (body.principalName !== undefined) schPatch.principal_name = body.principalName.trim();
      if (typeof body.dataRetentionDays === "number" && body.dataRetentionDays >= 30) {
        schPatch.data_retention_days = body.dataRetentionDays;
      }
      if (typeof body.requireGuardianConsent === "boolean") {
        schPatch.require_guardian_consent = body.requireGuardianConsent;
      }
      if (Object.keys(schPatch).length > 0) {
        await supabase.from("schools").update(schPatch).eq("id", actor.schoolId);
      }
    }
    return true;
  }

  const db = readLocalDb();
  const profile = db.profiles.find((p) => p.id === actor.id);
  if (!profile) return false;

  if (body.preferredTheme && ["light", "dark", "system"].includes(body.preferredTheme)) {
    profile.preferredTheme = body.preferredTheme;
  }
  if (body.requestDataDeletion) {
    profile.deletionRequestedAt = new Date().toISOString();
    db.auditLogs.unshift({
      id: `audit-${Date.now()}`,
      schoolId: actor.schoolId,
      actorId: actor.id,
      actorRole: actor.role,
      action: "DATA_DELETION_REQUESTED",
      entityType: "profile",
      entityId: actor.id,
      metadata: { requestedAt: profile.deletionRequestedAt },
      createdAt: new Date().toISOString(),
    });
  }
  if (actor.role === "admin") {
    const school = db.schools.find((s) => s.id === actor.schoolId);
    if (school) {
      if (body.schoolName && body.schoolName.trim().length >= 3) {
        school.name = body.schoolName.trim();
      }
      if (body.principalName !== undefined) school.principalName = body.principalName.trim();
      if (typeof body.dataRetentionDays === "number" && body.dataRetentionDays >= 30) {
        school.dataRetentionDays = body.dataRetentionDays;
      }
      if (typeof body.requireGuardianConsent === "boolean") {
        school.requireGuardianConsent = body.requireGuardianConsent;
      }
    }
  }
  writeLocalDb(db);
  return true;
}
