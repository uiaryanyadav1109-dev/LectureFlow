import { MessageSquare } from "lucide-react";
import { SectionPlaceholder } from "@/components/shared/section-placeholder";

export default function TutorPage() {
  return (
    <SectionPlaceholder
      title="AI Tutor"
      description="Lecture-grounded Q&A personalized with your Geniffy learner memory."
      emptyTitle="AI Tutor not active yet"
      emptyDescription="Grounded Q&A with transcript timestamps and Geniffy briefing injection will be enabled in a later phase."
      icon={MessageSquare}
    />
  );
}
