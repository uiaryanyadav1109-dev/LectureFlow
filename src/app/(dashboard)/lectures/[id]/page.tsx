import { notFound } from "next/navigation";
import { LectureDetailClient } from "@/components/lectures/LectureDetailClient";
import { requireUser } from "@/lib/auth/session";
import { getLectureDetail } from "@/services/lectures/lecture.service";

export default async function LectureWorkspacePage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const user = await requireUser();
  const { id } = await params;
  const detail = await getLectureDetail(user.id, id);

  if (!detail) {
    notFound();
  }

  return <LectureDetailClient lecture={detail.lecture} segments={detail.segments} />;
}
