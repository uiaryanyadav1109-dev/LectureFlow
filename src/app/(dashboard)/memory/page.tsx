import { Brain } from "lucide-react";
import { SectionPlaceholder } from "@/components/shared/section-placeholder";

export default function MemoryPage() {
  return (
    <SectionPlaceholder
      title="My Memory"
      description="Inspect and control what LectureFlow remembers in your isolated Geniffy space."
      emptyTitle="Geniffy memory dashboard coming in a later phase"
      emptyDescription="You will be able to inspect stored preferences, goals, and verified quiz outcomes, or forget individual memories and reset your space."
      icon={Brain}
    />
  );
}
