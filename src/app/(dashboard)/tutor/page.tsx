import { TutorChat, type ConversationSummary } from "@/components/tutor/TutorChat";
import { PageHeader } from "@/components/ui/page-header";
import { requireUser } from "@/lib/auth/session";
import { listUserLectures } from "@/services/lectures/lecture.service";
import { listConversations } from "@/services/tutor/tutor.service";

export default async function TutorPage({
  searchParams,
}: {
  searchParams: Promise<{ lectureId?: string }>;
}) {
  const user = await requireUser();
  const { lectureId } = await searchParams;

  const [conversations, lectures] = await Promise.all([
    listConversations(user.id),
    listUserLectures(user.id),
  ]);

  return (
    <div className="mx-auto max-w-6xl space-y-4">
      <PageHeader
        title="AI Tutor"
        description="Lecture-grounded explanations adapted to your Geniffy memory and teaching mode."
        breadcrumbs={[{ label: "Overview", href: "/dashboard" }, { label: "AI Tutor" }]}
      />
      <TutorChat
        initialConversations={conversations as ConversationSummary[]}
        lectures={lectures.map((l) => ({ id: l.id, title: l.title }))}
        initialLectureId={lectureId ?? null}
      />
    </div>
  );
}
