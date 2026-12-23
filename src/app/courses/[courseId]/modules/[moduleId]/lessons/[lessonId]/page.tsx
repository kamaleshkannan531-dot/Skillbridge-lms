import { notFound, redirect } from "next/navigation";
import { LmsShell } from "@/components/layout/lms-shell";
import { LessonPlayerClient } from "@/components/lms/lesson-player-client";
import { getAuthContext } from "@/lib/auth/session";
import { loadSchoolSnapshot } from "@/lib/db/repository";

export const dynamic = "force-dynamic";

export default async function IndividualLessonPage({
  params,
}: {
  params: Promise<{ courseId: string; moduleId: string; lessonId: string }>;
}) {
  const ctx = await getAuthContext();
  if (!ctx) redirect("/login");

  const { courseId, moduleId, lessonId } = await params;
  const db = await loadSchoolSnapshot(ctx.user.schoolId);

  const mod = db.modules.find((m) => m.id === moduleId && m.schoolId === ctx.user.schoolId);
  const lesson = db.lessons.find(
    (l) => l.id === lessonId && l.moduleId === moduleId && l.schoolId === ctx.user.schoolId
  );

  if (!mod || !lesson) notFound();

  const moduleLessons = db.lessons
    .filter((l) => l.moduleId === mod.id && l.schoolId === ctx.user.schoolId)
    .sort((a, b) => a.orderIndex - b.orderIndex);

  const currentIdx = moduleLessons.findIndex((l) => l.id === lesson.id);
  const prevLessonId = currentIdx > 0 ? moduleLessons[currentIdx - 1].id : undefined;
  const nextLessonId =
    currentIdx >= 0 && currentIdx < moduleLessons.length - 1
      ? moduleLessons[currentIdx + 1].id
      : undefined;

  const progress = db.lessonProgress.find(
    (lp) => lp.studentId === ctx.user.id && lp.lessonId === lesson.id
  );

  return (
    <LmsShell user={ctx.user} schoolName={ctx.schoolName}>
      <LessonPlayerClient
        courseId={courseId}
        mod={mod}
        lesson={lesson}
        defaultBand={ctx.user.gradeBand ?? "9-10"}
        initialCompleted={Boolean(progress?.isCompleted)}
        prevLessonId={prevLessonId}
        nextLessonId={nextLessonId}
      />
    </LmsShell>
  );
}
