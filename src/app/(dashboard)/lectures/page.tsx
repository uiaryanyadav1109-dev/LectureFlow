import { BookOpen } from "lucide-react";
import { SectionPlaceholder } from "@/components/shared/section-placeholder";

export default function LecturesPage() {
  return (
    <SectionPlaceholder
      title="My Lectures"
      description="Import YouTube lectures, upload .txt/.srt/.vtt transcripts, or paste study notes."
      emptyTitle="Lecture ingestion coming in the next phase"
      emptyDescription="YouTube metadata lookup, transcript parsing, and structured study kit generation will be enabled here."
      icon={BookOpen}
    />
  );
}
