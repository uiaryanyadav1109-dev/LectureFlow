import { notFound } from "next/navigation";
import { FlashcardStudyClient } from "@/components/flashcards/FlashcardStudyClient";
import { PageHeader } from "@/components/ui/page-header";
import { requireUser } from "@/lib/auth/session";
import { getDeckWithCards } from "@/services/learning/flashcards.service";

export default async function FlashcardDeckPage({
  params,
}: {
  params: Promise<{ deckId: string }>;
}) {
  const user = await requireUser();
  const { deckId } = await params;
  const data = await getDeckWithCards(user.id, deckId);

  if (!data) {
    notFound();
  }

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <PageHeader
        title={data.deck.title}
        description={`${data.cards.length} flashcards`}
        breadcrumbs={[
          { label: "Overview", href: "/dashboard" },
          { label: "Flashcards", href: "/flashcards" },
          { label: data.deck.title },
        ]}
      />
      <FlashcardStudyClient
        deck={data.deck}
        initialCards={data.cards}
        serverNowMs={data.serverNowMs}
      />
    </div>
  );
}
