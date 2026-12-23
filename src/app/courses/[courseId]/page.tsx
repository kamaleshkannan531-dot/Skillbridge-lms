import { CurriculumView } from "@/app/curriculum/page";

export const dynamic = "force-dynamic";

export default async function CourseCurriculumByIdPage({
  params,
}: {
  params: Promise<{ courseId: string }>;
}) {
  const { courseId } = await params;
  return <CurriculumView courseId={courseId} />;
}
