import { TutorChat, type ConversationSummary } from "@/components/tutor/TutorChat";
import type { TutorMessageItem } from "@/components/tutor/ChatMessage";
import { PageHeader } from "@/components/ui/page-header";
import { requireUser } from "@/lib/auth/session";
import { listUserLectures } from "@/services/lectures/lecture.service";
import {
  getConversationWithMessages,
  listConversations,
} from "@/services/tutor/tutor.service";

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

  const firstConvId = conversations[0]?.id as string | undefined;
  const initialDetail = firstConvId
    ? await getConversationWithMessages(user.id, firstConvId)
    : null;

  return (
    <div className="mx-auto max-w-6xl space-y-4">
      <PageHeader
        title="AI Tutor"
        description="Lecture-grounded explanations adapted to your Geniffy memory and teaching mode."
        breadcrumbs={[{ label: "Overview", href: "/dashboard" }, { label: "AI Tutor" }]}
      />
      <TutorChat
        initialConversations={conversations as ConversationSummary[]}
        initialMessages={(initialDetail?.messages ?? []) as TutorMessageItem[]}
        lectures={lectures.map((l) => ({ id: l.id, title: l.title }))}
        initialLectureId={lectureId ?? null}
      />
    </div>
  );
}
