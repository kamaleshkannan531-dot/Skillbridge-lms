import crypto from "crypto";
import { readLocalDb, writeLocalDb } from "@/lib/db/demo-store";
import { loadSchoolSnapshot, isSupabaseDbEnabled } from "@/lib/db/repository";
import { createSupabaseAdminClient } from "@/lib/supabase/server";
import type {
  Announcement,
  Assessment,
  AssessmentAttempt,
  Assignment,
  Certificate,
  CourseModule,
  GradeBand,
  Lesson,
  Submission,
  UserProfile,
} from "@/types/lms";

export async function toggleLessonProgressInDb(
  user: UserProfile,
  lessonId: string,
  isCompleted: boolean,
  addedSeconds: number
): Promise<{ ok: true } | { ok: false; error: string; status: number }> {
  const snapshot = await loadSchoolSnapshot(user.schoolId);
  const lesson = snapshot.lessons.find(
    (l) => l.id === lessonId && l.schoolId === user.schoolId
  );
  if (!lesson) {
    return { ok: false, error: "Lesson not found in your school.", status: 404 };
  }

  const now = new Date().toISOString();
  if (isSupabaseDbEnabled()) {
    const supabase = createSupabaseAdminClient();
    const existing = snapshot.lessonProgress.find(
      (lp) => lp.studentId === user.id && lp.lessonId === lesson.id
    );
    await supabase.from("lesson_progress").upsert(
      {
        school_id: user.schoolId,
        student_id: user.id,
        module_id: lesson.moduleId,
        lesson_id: lesson.id,
        is_completed: isCompleted,
        time_spent_seconds: (existing?.timeSpentSeconds ?? 0) + addedSeconds,
        completed_at: isCompleted ? existing?.completedAt || now : null,
        last_accessed_at: now,
      },
      { onConflict: "student_id,lesson_id" }
    );
    return { ok: true };
  }

  const db = readLocalDb();
  const existing = db.lessonProgress.find(
    (lp) => lp.studentId === user.id && lp.lessonId === lesson.id
  );
  if (existing) {
    existing.isCompleted = isCompleted;
    existing.timeSpentSeconds += addedSeconds;
    existing.lastAccessedAt = now;
    existing.completedAt = isCompleted ? existing.completedAt || now : null;
  } else {
    db.lessonProgress.push({
      id: `lp-${crypto.randomUUID()}`,
      schoolId: user.schoolId,
      studentId: user.id,
      moduleId: lesson.moduleId,
      lessonId: lesson.id,
      isCompleted,
      timeSpentSeconds: addedSeconds,
      completedAt: isCompleted ? now : null,
      lastAccessedAt: now,
    });
  }
  writeLocalDb(db);
  return { ok: true };
}

export async function createAssessmentInDb(
  actor: UserProfile,
  input: {
    moduleId?: string | null;
    title: string;
    description?: string;
    targetGradeBand?: GradeBand | null;
    durationMinutes: number;
    maxAttempts: number;
    passingMarks: number;
    randomizeQuestions: boolean;
    isFinalExam: boolean;
    questions: Array<{
      questionType: "mcq" | "true_false" | "fill_blank" | "short_answer" | "descriptive";
      prompt: string;
      correctAnswerText?: string;
      explanation?: string;
      marks: number;
      options?: Array<{ optionText: string; isCorrect: boolean }>;
    }>;
  }
): Promise<Assessment | null> {
  const snapshot = await loadSchoolSnapshot(actor.schoolId);
  const course = snapshot.courses.find((c) => c.schoolId === actor.schoolId);
  if (!course) return null;

  const totalMarks = input.questions.reduce((acc, q) => acc + q.marks, 0);
  const passingMarks = Math.min(totalMarks, input.passingMarks);

  if (isSupabaseDbEnabled()) {
    const supabase = createSupabaseAdminClient();
    const { data: asmt, error } = await supabase
      .from("assessments")
      .insert({
        school_id: actor.schoolId,
        course_id: course.id,
        module_id: input.moduleId ?? null,
        title: input.title,
        description: input.description ?? "",
        target_grade_band: input.targetGradeBand ?? null,
        duration_minutes: input.durationMinutes,
        max_attempts: input.maxAttempts,
        passing_marks: passingMarks,
        total_marks: totalMarks,
        randomize_questions: input.randomizeQuestions,
        is_final_exam: input.isFinalExam,
        is_published: true,
        available_from: new Date().toISOString(),
        created_by: actor.id,
      })
      .select("*")
      .single();

    if (error || !asmt) throw new Error(error?.message ?? "Failed to insert assessment.");

    for (let idx = 0; idx < input.questions.length; idx += 1) {
      const q = input.questions[idx];
      const { data: qRow, error: qErr } = await supabase
        .from("questions")
        .insert({
          school_id: actor.schoolId,
          assessment_id: asmt.id,
          question_type: q.questionType,
          prompt: q.prompt,
          correct_answer_text: q.correctAnswerText ?? null,
          explanation: q.explanation ?? "",
          marks: q.marks,
          order_index: idx + 1,
          is_in_bank: true,
        })
        .select("id")
        .single();

      if (qErr || !qRow) throw new Error(qErr?.message ?? "Failed to insert question.");

      if (q.options && q.options.length > 0) {
        await supabase.from("question_options").insert(
          q.options.map((opt, oIdx) => ({
            school_id: actor.schoolId,
            question_id: qRow.id,
            option_text: opt.optionText,
            is_correct: opt.isCorrect,
            order_index: oIdx + 1,
          }))
        );
      }
    }

    await supabase.from("audit_logs").insert({
      school_id: actor.schoolId,
      actor_id: actor.id,
      actor_role: actor.role,
      action: "CREATE_ASSESSMENT",
      entity_type: "assessment",
      entity_id: asmt.id,
      metadata: { title: input.title, totalMarks },
    });

    return {
      id: asmt.id,
      schoolId: asmt.school_id,
      courseId: asmt.course_id,
      moduleId: asmt.module_id,
      title: asmt.title,
      description: asmt.description,
      targetGradeBand: asmt.target_grade_band,
      durationMinutes: asmt.duration_minutes,
      maxAttempts: asmt.max_attempts,
      passingMarks: Number(asmt.passing_marks),
      totalMarks: Number(asmt.total_marks),
      randomizeQuestions: asmt.randomize_questions,
      isFinalExam: asmt.is_final_exam,
      isPublished: asmt.is_published,
      availableFrom: asmt.available_from,
      availableUntil: asmt.available_until,
    };
  }

  const db = readLocalDb();
  const assessmentId = `asmt-${crypto.randomUUID()}`;
  const newAssessment: Assessment = {
    id: assessmentId,
    schoolId: actor.schoolId,
    courseId: course.id,
    moduleId: input.moduleId ?? null,
    title: input.title,
    description: input.description ?? "",
    targetGradeBand: input.targetGradeBand ?? null,
    durationMinutes: input.durationMinutes,
    maxAttempts: input.maxAttempts,
    passingMarks,
    totalMarks,
    randomizeQuestions: input.randomizeQuestions,
    isFinalExam: input.isFinalExam,
    isPublished: true,
    availableFrom: new Date().toISOString(),
    availableUntil: null,
  };
  db.assessments.push(newAssessment);

  input.questions.forEach((q, idx) => {
    const qId = `q-${crypto.randomUUID()}`;
    db.questions.push({
      id: qId,
      schoolId: actor.schoolId,
      assessmentId,
      questionType: q.questionType,
      prompt: q.prompt,
      correctAnswerText: q.correctAnswerText ?? null,
      explanation: q.explanation ?? "",
      marks: q.marks,
      orderIndex: idx + 1,
      isInBank: true,
    });
    q.options?.forEach((opt, oIdx) => {
      db.questionOptions.push({
        id: `opt-${crypto.randomUUID()}`,
        schoolId: actor.schoolId,
        questionId: qId,
        optionText: opt.optionText,
        isCorrect: opt.isCorrect,
        orderIndex: oIdx + 1,
      });
    });
  });

  db.auditLogs.unshift({
    id: `audit-${crypto.randomUUID()}`,
    schoolId: actor.schoolId,
    actorId: actor.id,
    actorRole: actor.role,
    action: "CREATE_ASSESSMENT",
    entityType: "assessment",
    entityId: assessmentId,
    metadata: { title: newAssessment.title, totalMarks },
    createdAt: new Date().toISOString(),
  });

  writeLocalDb(db);
  return newAssessment;
}

export async function createAttemptInDb(attempt: AssessmentAttempt): Promise<AssessmentAttempt> {
  if (isSupabaseDbEnabled()) {
    const supabase = createSupabaseAdminClient();
    const { data, error } = await supabase
      .from("assessment_attempts")
      .insert({
        school_id: attempt.schoolId,
        assessment_id: attempt.assessmentId,
        student_id: attempt.studentId,
        attempt_number: attempt.attemptNumber,
        question_order: attempt.questionOrder,
        status: attempt.status,
        started_at: attempt.startedAt,
        expires_at: attempt.expiresAt,
        max_score: attempt.maxScore,
      })
      .select("*")
      .single();
    if (error || !data) throw new Error(error?.message ?? "Failed to create attempt.");
    return { ...attempt, id: data.id };
  }

  const db = readLocalDb();
  db.attempts.push(attempt);
  writeLocalDb(db);
  return attempt;
}

export async function upsertStudentAnswerInDb(input: {
  schoolId: string;
  attemptId: string;
  questionId: string;
  selectedOptionId?: string | null;
  answerText?: string | null;
  savedAt: string;
}): Promise<void> {
  if (isSupabaseDbEnabled()) {
    const supabase = createSupabaseAdminClient();
    await supabase.from("student_answers").upsert(
      {
        school_id: input.schoolId,
        attempt_id: input.attemptId,
        question_id: input.questionId,
        selected_option_id: input.selectedOptionId ?? null,
        answer_text: input.answerText ?? null,
        saved_at: input.savedAt,
      },
      { onConflict: "attempt_id,question_id" }
    );
    return;
  }

  const db = readLocalDb();
  const existing = db.studentAnswers.find(
    (sa) => sa.attemptId === input.attemptId && sa.questionId === input.questionId
  );
  if (existing) {
    existing.selectedOptionId = input.selectedOptionId ?? null;
    existing.answerText = input.answerText ?? null;
    existing.savedAt = input.savedAt;
  } else {
    db.studentAnswers.push({
      id: `sa-${crypto.randomUUID()}`,
      schoolId: input.schoolId,
      attemptId: input.attemptId,
      questionId: input.questionId,
      selectedOptionId: input.selectedOptionId ?? null,
      answerText: input.answerText ?? null,
      isCorrect: null,
      marksAwarded: 0,
      savedAt: input.savedAt,
    });
  }
  writeLocalDb(db);
}

export async function createAssignmentInDb(
  actor: UserProfile,
  input: {
    moduleId: string;
    title: string;
    instructions: string;
    rubric?: string;
    targetGradeBand?: GradeBand | null;
    maxMarks: number;
    dueDate?: string;
  }
): Promise<Assignment | null> {
  const snapshot = await loadSchoolSnapshot(actor.schoolId);
  const course = snapshot.courses.find((c) => c.schoolId === actor.schoolId);
  if (!course) return null;

  if (isSupabaseDbEnabled()) {
    const supabase = createSupabaseAdminClient();
    const { data, error } = await supabase
      .from("assignments")
      .insert({
        school_id: actor.schoolId,
        course_id: course.id,
        module_id: input.moduleId,
        title: input.title,
        instructions: input.instructions,
        rubric: input.rubric ?? "Clarity, Relevance, and Practical Effort",
        target_grade_band: input.targetGradeBand ?? null,
        max_marks: input.maxMarks,
        due_date: input.dueDate || null,
        is_published: true,
        created_by: actor.id,
      })
      .select("*")
      .single();
    if (error || !data) throw new Error(error?.message ?? "Failed to create assignment.");
    return {
      id: data.id,
      schoolId: data.school_id,
      courseId: data.course_id,
      moduleId: data.module_id,
      title: data.title,
      instructions: data.instructions,
      rubric: data.rubric,
      targetGradeBand: data.target_grade_band,
      maxMarks: Number(data.max_marks),
      dueDate: data.due_date,
      isPublished: data.is_published,
    };
  }

  const db = readLocalDb();
  const newAssignment: Assignment = {
    id: `asg-${crypto.randomUUID()}`,
    schoolId: actor.schoolId,
    courseId: course.id,
    moduleId: input.moduleId,
    title: input.title,
    instructions: input.instructions,
    rubric: input.rubric ?? "Clarity, Relevance, and Practical Effort",
    targetGradeBand: input.targetGradeBand ?? null,
    maxMarks: input.maxMarks,
    dueDate: input.dueDate || null,
    isPublished: true,
  };
  db.assignments.push(newAssignment);
  writeLocalDb(db);
  return newAssignment;
}

export async function upsertSubmissionInDb(
  user: UserProfile,
  input: {
    assignmentId: string;
    submissionText: string;
    attachmentName?: string | null;
    attachmentUrl?: string | null;
  }
): Promise<void> {
  const now = new Date().toISOString();
  if (isSupabaseDbEnabled()) {
    const supabase = createSupabaseAdminClient();
    await supabase.from("submissions").upsert(
      {
        school_id: user.schoolId,
        assignment_id: input.assignmentId,
        student_id: user.id,
        submission_text: input.submissionText,
        attachment_name: input.attachmentName ?? null,
        attachment_url: input.attachmentUrl ?? null,
        status: "submitted",
        submitted_at: now,
      },
      { onConflict: "assignment_id,student_id" }
    );
    return;
  }

  const db = readLocalDb();
  const existing = db.submissions.find(
    (s) => s.assignmentId === input.assignmentId && s.studentId === user.id
  );
  if (existing) {
    existing.submissionText = input.submissionText;
    existing.attachmentName = input.attachmentName ?? existing.attachmentName ?? null;
    existing.attachmentUrl = input.attachmentUrl ?? existing.attachmentUrl ?? null;
    existing.status = "submitted";
    existing.submittedAt = now;
  } else {
    db.submissions.push({
      id: `sub-${crypto.randomUUID()}`,
      schoolId: user.schoolId,
      assignmentId: input.assignmentId,
      studentId: user.id,
      submissionText: input.submissionText,
      attachmentName: input.attachmentName ?? null,
      attachmentUrl: input.attachmentUrl ?? null,
      status: "submitted",
      submittedAt: now,
      score: null,
      teacherFeedback: null,
      gradedBy: null,
      gradedAt: null,
    });
  }
  writeLocalDb(db);
}

export async function gradeSubmissionInDb(
  teacher: UserProfile,
  submission: Submission,
  assignment: Assignment,
  boundedScore: number,
  feedback: string
): Promise<Submission> {
  const now = new Date().toISOString();
  const pct = Math.round((boundedScore / assignment.maxMarks) * 100);

  if (isSupabaseDbEnabled()) {
    const supabase = createSupabaseAdminClient();
    await supabase
      .from("submissions")
      .update({
        score: boundedScore,
        teacher_feedback: feedback,
        status: "graded",
        graded_by: teacher.id,
        graded_at: now,
      })
      .eq("id", submission.id);

    await supabase.from("grades").upsert(
      {
        school_id: teacher.schoolId,
        student_id: submission.studentId,
        course_id: assignment.courseId,
        module_id: assignment.moduleId,
        source_type: "assignment",
        source_id: assignment.id,
        title: assignment.title,
        score: boundedScore,
        max_score: assignment.maxMarks,
        percentage: pct,
        feedback,
        graded_by: teacher.id,
        graded_at: now,
      },
      { onConflict: "student_id,source_type,source_id" }
    );

    return {
      ...submission,
      score: boundedScore,
      teacherFeedback: feedback,
      status: "graded",
      gradedBy: teacher.id,
      gradedAt: now,
    };
  }

  const db = readLocalDb();
  const target = db.submissions.find((s) => s.id === submission.id)!;
  target.score = boundedScore;
  target.teacherFeedback = feedback;
  target.status = "graded";
  target.gradedBy = teacher.id;
  target.gradedAt = now;

  const existingGrade = db.grades.find(
    (g) =>
      g.studentId === submission.studentId &&
      g.sourceType === "assignment" &&
      g.sourceId === assignment.id
  );
  if (existingGrade) {
    existingGrade.score = boundedScore;
    existingGrade.maxScore = assignment.maxMarks;
    existingGrade.percentage = pct;
    existingGrade.feedback = feedback;
    existingGrade.gradedBy = teacher.id;
    existingGrade.gradedAt = now;
  } else {
    db.grades.push({
      id: `grd-${crypto.randomUUID()}`,
      schoolId: teacher.schoolId,
      studentId: submission.studentId,
      courseId: assignment.courseId,
      moduleId: assignment.moduleId,
      sourceType: "assignment",
      sourceId: assignment.id,
      title: assignment.title,
      score: boundedScore,
      maxScore: assignment.maxMarks,
      percentage: pct,
      feedback,
      gradedBy: teacher.id,
      gradedAt: now,
    });
  }
  writeLocalDb(db);
  return target;
}

export async function createLessonInDb(
  actor: UserProfile,
  input: {
    moduleId: string;
    title: string;
    content6_8: string;
    content9_10: string;
    content11_12: string;
    videoUrl?: string;
    attachmentName?: string;
    durationMinutes: number;
  }
): Promise<Lesson | null> {
  const snapshot = await loadSchoolSnapshot(actor.schoolId);
  const mod = snapshot.modules.find(
    (m) => m.id === input.moduleId && m.schoolId === actor.schoolId
  );
  if (!mod) return null;

  const existingCount = snapshot.lessons.filter((l) => l.moduleId === mod.id).length;

  if (isSupabaseDbEnabled()) {
    const supabase = createSupabaseAdminClient();
    const { data, error } = await supabase
      .from("lessons")
      .insert({
        school_id: actor.schoolId,
        module_id: mod.id,
        order_index: existingCount + 1,
        title: input.title,
        content_6_8: input.content6_8,
        content_9_10: input.content9_10,
        content_11_12: input.content11_12,
        video_url: input.videoUrl || null,
        attachment_name: input.attachmentName || null,
        duration_minutes: input.durationMinutes,
        is_published: true,
        created_by: actor.id,
      })
      .select("*")
      .single();

    if (error || !data) throw new Error(error?.message ?? "Failed to create lesson.");
    const attachmentUrl = input.attachmentName ? `/api/materials/${data.id}` : null;
    if (attachmentUrl) {
      await supabase.from("lessons").update({ attachment_url: attachmentUrl }).eq("id", data.id);
    }

    return {
      id: data.id,
      schoolId: data.school_id,
      moduleId: data.module_id,
      orderIndex: data.order_index,
      title: data.title,
      content6_8: data.content_6_8,
      content9_10: data.content_9_10,
      content11_12: data.content_11_12,
      videoUrl: data.video_url,
      attachmentUrl,
      attachmentName: data.attachment_name,
      durationMinutes: data.duration_minutes,
      isPublished: data.is_published,
    };
  }

  const db = readLocalDb();
  const lessonId = `les-${crypto.randomUUID()}`;
  const newLesson: Lesson = {
    id: lessonId,
    schoolId: actor.schoolId,
    moduleId: mod.id,
    orderIndex: existingCount + 1,
    title: input.title,
    content6_8: input.content6_8,
    content9_10: input.content9_10,
    content11_12: input.content11_12,
    videoUrl: input.videoUrl || null,
    attachmentUrl: input.attachmentName ? `/api/materials/${lessonId}` : null,
    attachmentName: input.attachmentName || null,
    durationMinutes: input.durationMinutes,
    isPublished: true,
  };
  db.lessons.push(newLesson);

  if (input.attachmentName) {
    db.studyMaterials.push({
      id: lessonId,
      schoolId: actor.schoolId,
      moduleId: mod.id,
      title: `${mod.title} — ${input.title}`,
      fileName: input.attachmentName,
      mimeType: "text/plain",
      contentText: `SkillBridge LMS Study Material\nModule: ${mod.title}\nLesson: ${input.title}\n\n${input.content9_10}\n`,
      uploadedBy: actor.id,
      createdAt: new Date().toISOString(),
    });
  }

  writeLocalDb(db);
  return newLesson;
}

export async function updateModuleInDb(
  actor: UserProfile,
  moduleId: string,
  patch: Partial<Pick<CourseModule, "title" | "summary" | "learningObjectives" | "estimatedMinutes" | "isPublished" | "realLifeExamples" | "practicalActivities" | "studyNotes">>
): Promise<CourseModule | null> {
  if (isSupabaseDbEnabled()) {
    const supabase = createSupabaseAdminClient();
    const updatePayload: Record<string, unknown> = {};
    if (patch.title !== undefined) updatePayload.title = patch.title;
    if (patch.summary !== undefined) updatePayload.summary = patch.summary;
    if (patch.learningObjectives !== undefined) updatePayload.learning_objectives = patch.learningObjectives;
    if (patch.estimatedMinutes !== undefined) updatePayload.estimated_minutes = patch.estimatedMinutes;
    if (patch.isPublished !== undefined) updatePayload.is_published = patch.isPublished;
    if (patch.realLifeExamples !== undefined) updatePayload.real_life_examples = patch.realLifeExamples;
    if (patch.practicalActivities !== undefined) updatePayload.practical_activities = patch.practicalActivities;
    if (patch.studyNotes !== undefined) updatePayload.study_notes = patch.studyNotes;

    const { data } = await supabase
      .from("modules")
      .update(updatePayload)
      .eq("id", moduleId)
      .eq("school_id", actor.schoolId)
      .select("*")
      .single();

    if (!data) return null;
    await supabase.from("audit_logs").insert({
      school_id: actor.schoolId,
      actor_id: actor.id,
      actor_role: actor.role,
      action: "UPDATE_CURRICULUM_MODULE",
      entity_type: "module",
      entity_id: data.id,
      metadata: { title: data.title },
    });

    return {
      id: data.id,
      schoolId: data.school_id,
      courseId: data.course_id,
      orderIndex: data.order_index,
      title: data.title,
      summary: data.summary,
      learningObjectives: data.learning_objectives ?? [],
      realLifeExamples: data.real_life_examples,
      practicalActivities: data.practical_activities,
      studyNotes: data.study_notes,
      practiceQuestions: data.practice_questions ?? [],
      estimatedMinutes: data.estimated_minutes,
      isPublished: data.is_published,
    };
  }

  const db = readLocalDb();
  const mod = db.modules.find((m) => m.id === moduleId && m.schoolId === actor.schoolId);
  if (!mod) return null;

  Object.assign(mod, patch);
  db.auditLogs.unshift({
    id: `audit-${Date.now()}`,
    schoolId: actor.schoolId,
    actorId: actor.id,
    actorRole: actor.role,
    action: "UPDATE_CURRICULUM_MODULE",
    entityType: "module",
    entityId: mod.id,
    metadata: { title: mod.title },
    createdAt: new Date().toISOString(),
  });
  writeLocalDb(db);
  return mod;
}

export async function createAnnouncementInDb(
  actor: UserProfile,
  input: {
    title: string;
    body: string;
    audienceRole?: "student" | "teacher" | "admin" | null;
    isPinned: boolean;
  }
): Promise<Announcement> {
  if (isSupabaseDbEnabled()) {
    const supabase = createSupabaseAdminClient();
    const { data, error } = await supabase
      .from("announcements")
      .insert({
        school_id: actor.schoolId,
        title: input.title,
        body: input.body,
        audience_role: input.audienceRole ?? null,
        is_pinned: input.isPinned,
        published_by: actor.id,
      })
      .select("*")
      .single();
    if (error || !data) throw new Error(error?.message ?? "Failed to create announcement.");
    return {
      id: data.id,
      schoolId: data.school_id,
      title: data.title,
      body: data.body,
      audienceRole: data.audience_role,
      sectionId: data.section_id,
      isPinned: data.is_pinned,
      publishedBy: data.published_by,
      publishedAt: data.published_at,
    };
  }

  const db = readLocalDb();
  const announcement: Announcement = {
    id: `ann-${crypto.randomUUID()}`,
    schoolId: actor.schoolId,
    title: input.title,
    body: input.body,
    audienceRole: input.audienceRole ?? null,
    sectionId: null,
    isPinned: input.isPinned,
    publishedBy: actor.id,
    publishedAt: new Date().toISOString(),
  };
  db.announcements.unshift(announcement);
  writeLocalDb(db);
  return announcement;
}

export async function verifyCertificatePublic(certCode: string): Promise<Certificate | null> {
  if (isSupabaseDbEnabled()) {
    const supabase = createSupabaseAdminClient();
    const { data } = await supabase
      .from("certificates")
      .select("*")
      .eq("certificate_code", certCode)
      .single();
    if (!data) return null;
    return {
      id: data.id,
      schoolId: data.school_id,
      studentId: data.student_id,
      courseId: data.course_id,
      certificateCode: data.certificate_code,
      studentNameSnapshot: data.student_name_snapshot,
      schoolNameSnapshot: data.school_name_snapshot,
      courseTitleSnapshot: data.course_title_snapshot,
      completionPercentage: Number(data.completion_percentage ?? 100),
      issuedAt: data.issued_at,
      revokedAt: data.revoked_at,
    };
  }

  const db = readLocalDb();
  return (
    db.certificates.find((c) => c.certificateCode === certCode || c.id === certCode) ?? null
  );
}
