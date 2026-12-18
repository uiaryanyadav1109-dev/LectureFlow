import { CalendarClock } from "lucide-react";
import { SectionPlaceholder } from "@/components/shared/section-placeholder";

export default function RevisionPage() {
  return (
    <SectionPlaceholder
      title="Revision Planner"
      description="Prioritized revision tasks based on weak topics and verified quiz outcomes."
      emptyTitle="No revision plan yet"
      emptyDescription="Personalized revision recommendations will appear here once quiz tracking is active."
      icon={CalendarClock}
    />
  );
}
