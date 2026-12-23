import fs from "fs";
import path from "path";
import { createClient } from "@supabase/supabase-js";
import { buildDemoSeedState, writeLocalDb } from "../src/lib/db/demo-store";

function loadEnvLocal() {
  const envPath = path.join(process.cwd(), ".env.local");
  if (!fs.existsSync(envPath)) return;
  const lines = fs.readFileSync(envPath, "utf8").split(/\r?\n/);
  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) continue;
    const eqIdx = trimmed.indexOf("=");
    if (eqIdx === -1) continue;
    const key = trimmed.slice(0, eqIdx).trim();
    let val = trimmed.slice(eqIdx + 1).trim();
    if (
      (val.startsWith('"') && val.endsWith('"')) ||
      (val.startsWith("'") && val.endsWith("'"))
    ) {
      val = val.slice(1, -1);
    }
    if (!process.env[key]) {
      process.env[key] = val;
    }
  }
}

loadEnvLocal();

async function seed() {
  const state = buildDemoSeedState();
  writeLocalDb(state);
  console.log(
    `[SkillBridge Seed] Local demo DB initialized: ${state.schools.length} school, ${state.profiles.length} users, ${state.modules.length} modules, ${state.lessons.length} lessons, ${state.assessments.length} assessments, ${state.assignments.length} assignments.`
  );

  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

  if (
    supabaseUrl &&
    serviceKey &&
    !supabaseUrl.includes("your-project-ref") &&
    !serviceKey.includes("your-supabase-service-role-key")
  ) {
    console.log("[SkillBridge Seed] Supabase credentials detected. Seeding Supabase PostgreSQL...");
    const supabase = createClient(supabaseUrl, serviceKey, {
      auth: { autoRefreshToken: false, persistSession: false },
    });

    const school = state.schools[0];
    const { error: schoolErr } = await supabase.from("schools").upsert({
      id: school.id,
      name: school.name,
      code: school.code,
      address: school.address,
      city: school.city,
      state: school.state,
      contact_email: school.contactEmail,
      principal_name: school.principalName,
      data_retention_days: school.dataRetentionDays,
      require_guardian_consent: school.requireGuardianConsent,
      is_demo: true,
      is_active: true,
    });
    if (schoolErr) {
      throw new Error(
        `Supabase schools upsert failed (${schoolErr.message}). Have you run supabase/full_setup.sql in Supabase SQL Editor yet?`
      );
    }

    for (const cls of state.classes) {
      await supabase.from("classes").upsert({
        id: cls.id,
        school_id: cls.schoolId,
        grade_number: cls.gradeNumber,
        name: cls.name,
        grade_band: cls.gradeBand,
        academic_year: cls.academicYear,
      });
    }

    // Map deterministic demo IDs to real Supabase Auth UUIDs
    const { data: existingUsers } = await supabase.auth.admin.listUsers();
    const idMap = new Map<string, string>();
    const demoPassword = process.env.DEMO_SEED_PASSWORD || "DemoPass@2026";

    for (const profile of state.profiles) {
      let authId = existingUsers?.users.find(
        (u) => u.email?.toLowerCase() === profile.email.toLowerCase()
      )?.id;
      if (!authId) {
        const { data: created, error } = await supabase.auth.admin.createUser({
          email: profile.email,
          password: demoPassword,
          email_confirm: true,
          user_metadata: { full_name: profile.fullName, role: profile.role },
        });
        if (error) {
          throw new Error(`Failed creating Supabase auth user ${profile.email}: ${error.message}`);
        }
        authId = created.user?.id;
      }
      if (!authId) continue;

      idMap.set(profile.id, authId);

      await supabase.from("profiles").upsert({
        id: authId,
        school_id: profile.schoolId,
        role: profile.role,
        full_name: profile.fullName,
        email: profile.email,
        admission_or_staff_id: profile.admissionOrStaffId,
        class_id: profile.classId,
        grade_band: profile.gradeBand,
        accommodation_extra_minutes: profile.accommodationExtraMinutes,
        guardian_consent_status: profile.guardianConsentStatus,
        guardian_contact_masked: profile.guardianContactMasked,
        guardian_consent_at: profile.guardianConsentAt,
        preferred_theme: profile.preferredTheme,
        is_active: profile.isActive,
      });
    }

    const resolveUser = (oldId?: string | null) => (oldId ? idMap.get(oldId) ?? null : null);

    for (const sec of state.sections) {
      await supabase.from("sections").upsert({
        id: sec.id,
        school_id: sec.schoolId,
        class_id: sec.classId,
        name: sec.name,
        teacher_id: resolveUser(sec.teacherId),
      });
    }

    for (const profile of state.profiles) {
      const uid = resolveUser(profile.id);
      if (uid && profile.sectionId) {
        await supabase.from("profiles").update({ section_id: profile.sectionId }).eq("id", uid);
      }
    }

    for (const course of state.courses) {
      await supabase.from("courses").upsert({
        id: course.id,
        school_id: course.schoolId,
        code: course.code,
        title: course.title,
        subtitle: course.subtitle,
        description: course.description,
        passing_percentage: course.passingPercentage,
        certificate_min_completion: course.certificateMinCompletion,
        is_published: course.isPublished,
      });
    }

    for (const enr of state.enrollments) {
      const uid = resolveUser(enr.studentId);
      if (!uid) continue;
      await supabase.from("enrollments").upsert(
        {
          school_id: enr.schoolId,
          course_id: enr.courseId,
          student_id: uid,
          section_id: enr.sectionId,
          status: enr.status,
        },
        { onConflict: "course_id,student_id" }
      );
    }

    for (const mod of state.modules) {
      await supabase.from("modules").upsert({
        id: mod.id,
        school_id: mod.schoolId,
        course_id: mod.courseId,
        order_index: mod.orderIndex,
        title: mod.title,
        summary: mod.summary,
        learning_objectives: mod.learningObjectives,
        real_life_examples: mod.realLifeExamples,
        practical_activities: mod.practicalActivities,
        study_notes: mod.studyNotes,
        practice_questions: mod.practiceQuestions,
        estimated_minutes: mod.estimatedMinutes,
        is_published: mod.isPublished,
      });
    }

    for (const lesson of state.lessons) {
      await supabase.from("lessons").upsert({
        id: lesson.id,
        school_id: lesson.schoolId,
        module_id: lesson.moduleId,
        order_index: lesson.orderIndex,
        title: lesson.title,
        content_6_8: lesson.content6_8,
        content_9_10: lesson.content9_10,
        content_11_12: lesson.content11_12,
        video_url: lesson.videoUrl,
        attachment_url: lesson.attachmentUrl,
        attachment_name: lesson.attachmentName,
        duration_minutes: lesson.durationMinutes,
        is_published: lesson.isPublished,
      });
    }

    for (const asmt of state.assessments) {
      await supabase.from("assessments").upsert({
        id: asmt.id,
        school_id: asmt.schoolId,
        course_id: asmt.courseId,
        module_id: asmt.moduleId,
        title: asmt.title,
        description: asmt.description,
        target_grade_band: asmt.targetGradeBand,
        duration_minutes: asmt.durationMinutes,
        max_attempts: asmt.maxAttempts,
        passing_marks: asmt.passingMarks,
        total_marks: asmt.totalMarks,
        randomize_questions: asmt.randomizeQuestions,
        is_final_exam: asmt.isFinalExam,
        is_published: asmt.isPublished,
        available_from: asmt.availableFrom,
        available_until: asmt.availableUntil,
      });
    }

    for (const q of state.questions) {
      await supabase.from("questions").upsert({
        id: q.id,
        school_id: q.schoolId,
        assessment_id: q.assessmentId,
        question_type: q.questionType,
        prompt: q.prompt,
        correct_answer_text: q.correctAnswerText,
        explanation: q.explanation,
        marks: q.marks,
        order_index: q.orderIndex,
        is_in_bank: q.isInBank,
      });
    }

    for (const opt of state.questionOptions) {
      await supabase.from("question_options").upsert({
        id: opt.id,
        school_id: opt.schoolId,
        question_id: opt.questionId,
        option_text: opt.optionText,
        is_correct: opt.isCorrect,
        order_index: opt.orderIndex,
      });
    }

    for (const asg of state.assignments) {
      await supabase.from("assignments").upsert({
        id: asg.id,
        school_id: asg.schoolId,
        course_id: asg.courseId,
        module_id: asg.moduleId,
        title: asg.title,
        instructions: asg.instructions,
        rubric: asg.rubric,
        target_grade_band: asg.targetGradeBand,
        max_marks: asg.maxMarks,
        due_date: asg.dueDate,
        is_published: asg.isPublished,
      });
    }

    for (const ann of state.announcements) {
      await supabase.from("announcements").upsert({
        id: ann.id,
        school_id: ann.schoolId,
        title: ann.title,
        body: ann.body,
        audience_role: ann.audienceRole,
        is_pinned: ann.isPinned,
        published_by: resolveUser(ann.publishedBy),
        published_at: ann.publishedAt,
      });
    }

    for (const ach of state.achievements) {
      await supabase.from("achievements").upsert({
        id: ach.id,
        school_id: ach.schoolId,
        code: ach.code,
        title: ach.title,
        description: ach.description,
        badge_icon: ach.badgeIcon,
        milestone_type: ach.milestoneType,
        threshold: ach.threshold,
      });
    }

    for (const lp of state.lessonProgress) {
      const uid = resolveUser(lp.studentId);
      if (!uid) continue;
      await supabase.from("lesson_progress").upsert(
        {
          school_id: lp.schoolId,
          student_id: uid,
          module_id: lp.moduleId,
          lesson_id: lp.lessonId,
          is_completed: lp.isCompleted,
          time_spent_seconds: lp.timeSpentSeconds,
          completed_at: lp.completedAt,
          last_accessed_at: lp.lastAccessedAt,
        },
        { onConflict: "student_id,lesson_id" }
      );
    }

    for (const att of state.attempts) {
      const uid = resolveUser(att.studentId);
      if (!uid) continue;
      await supabase.from("assessment_attempts").upsert(
        {
          id: att.id,
          school_id: att.schoolId,
          assessment_id: att.assessmentId,
          student_id: uid,
          attempt_number: att.attemptNumber,
          question_order: att.questionOrder,
          status: att.status,
          started_at: att.startedAt,
          expires_at: att.expiresAt,
          submitted_at: att.submittedAt,
          objective_score: att.objectiveScore,
          descriptive_score: att.descriptiveScore,
          total_score: att.totalScore,
          max_score: att.maxScore,
          percentage: att.percentage,
          passed: att.passed,
          teacher_feedback: att.teacherFeedback,
          graded_by: resolveUser(att.gradedBy),
          graded_at: att.gradedAt,
        },
        { onConflict: "assessment_id,student_id,attempt_number" }
      );
    }

    for (const ans of state.studentAnswers) {
      await supabase.from("student_answers").upsert(
        {
          school_id: ans.schoolId,
          attempt_id: ans.attemptId,
          question_id: ans.questionId,
          selected_option_id: ans.selectedOptionId,
          answer_text: ans.answerText,
          is_correct: ans.isCorrect,
          marks_awarded: ans.marksAwarded,
          teacher_comment: ans.teacherComment,
          saved_at: ans.savedAt,
        },
        { onConflict: "attempt_id,question_id" }
      );
    }

    for (const sub of state.submissions) {
      const uid = resolveUser(sub.studentId);
      if (!uid) continue;
      await supabase.from("submissions").upsert(
        {
          school_id: sub.schoolId,
          assignment_id: sub.assignmentId,
          student_id: uid,
          submission_text: sub.submissionText,
          attachment_url: sub.attachmentUrl,
          attachment_name: sub.attachmentName,
          status: sub.status,
          submitted_at: sub.submittedAt,
          score: sub.score,
          teacher_feedback: sub.teacherFeedback,
          graded_by: resolveUser(sub.gradedBy),
          graded_at: sub.gradedAt,
        },
        { onConflict: "assignment_id,student_id" }
      );
    }

    for (const grd of state.grades) {
      const uid = resolveUser(grd.studentId);
      if (!uid) continue;
      await supabase.from("grades").upsert(
        {
          school_id: grd.schoolId,
          student_id: uid,
          course_id: grd.courseId,
          module_id: grd.moduleId,
          source_type: grd.sourceType,
          source_id: grd.sourceId,
          title: grd.title,
          score: grd.score,
          max_score: grd.maxScore,
          percentage: grd.percentage,
          feedback: grd.feedback,
          graded_by: resolveUser(grd.gradedBy),
          graded_at: grd.gradedAt,
        },
        { onConflict: "student_id,source_type,source_id" }
      );
    }

    for (const sa of state.studentAchievements) {
      const uid = resolveUser(sa.studentId);
      if (!uid) continue;
      await supabase.from("student_achievements").upsert(
        {
          school_id: sa.schoolId,
          student_id: uid,
          achievement_id: sa.achievementId,
          unlocked_at: sa.unlockedAt,
        },
        { onConflict: "student_id,achievement_id" }
      );
    }

    for (const cert of state.certificates) {
      const uid = resolveUser(cert.studentId);
      if (!uid) continue;
      await supabase.from("certificates").upsert(
        {
          school_id: cert.schoolId,
          student_id: uid,
          course_id: cert.courseId,
          certificate_code: cert.certificateCode,
          student_name_snapshot: cert.studentNameSnapshot,
          school_name_snapshot: cert.schoolNameSnapshot,
          course_title_snapshot: cert.courseTitleSnapshot,
          completion_percentage: cert.completionPercentage,
          issued_at: cert.issuedAt,
        },
        { onConflict: "student_id,course_id" }
      );
    }

    console.log("[SkillBridge Seed] Full Supabase PostgreSQL seeding complete.");
  }
}

seed().catch((err) => {
  console.error("[SkillBridge Seed] Error:", err);
  process.exit(1);
});
