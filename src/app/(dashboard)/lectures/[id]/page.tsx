import { notFound } from "next/navigation";
import { LectureDetailClient } from "@/components/lectures/LectureDetailClient";
import { requireUser } from "@/lib/auth/session";
import { getGeneratedContentForLecture } from "@/services/ai/ai-orchestrator.service";
import { getLectureDetail } from "@/services/lectures/lecture.service";

export default async function LectureWorkspacePage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const user = await requireUser();
  const { id } = await params;
  const [detail, generated] = await Promise.all([
    getLectureDetail(user.id, id),
    getGeneratedContentForLecture(user.id, id).catch(() => null),
  ]);

  if (!detail) {
    notFound();
  }

  return (
    <LectureDetailClient
      lecture={detail.lecture}
      segments={detail.segments}
      generated={generated}
    />
  );
}
