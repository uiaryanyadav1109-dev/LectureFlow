import { Layers } from "lucide-react";
import { SectionPlaceholder } from "@/components/shared/section-placeholder";

export default function FlashcardsPage() {
  return (
    <SectionPlaceholder
      title="Flashcards"
      description="Active-recall flashcard decks generated from your lecture topics."
      emptyTitle="No flashcard decks available yet"
      emptyDescription="Flashcard generation and interactive review mode will be implemented in a later phase."
      icon={Layers}
    />
  );
}
