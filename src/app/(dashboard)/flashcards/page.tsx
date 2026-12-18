import Link from "next/link";
import { Layers } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { PageHeader } from "@/components/ui/page-header";
import { requireUser } from "@/lib/auth/session";
import { listDecks } from "@/services/learning/flashcards.service";

export default async function FlashcardsPage() {
  const user = await requireUser();
  const decks = await listDecks(user.id);

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <PageHeader
        title="Flashcards"
        description="Active-recall decks with SM-2 spaced repetition scheduling."
        breadcrumbs={[{ label: "Overview", href: "/dashboard" }, { label: "Flashcards" }]}
      />

      {decks.length === 0 ? (
        <EmptyState
          icon={Layers}
          title="No flashcard decks yet"
          description="Open an imported lecture and click 'Generate Flashcards' to create your first study deck."
          action={
            <Button variant="secondary" asChild>
              <Link href="/lectures">Go to My Lectures</Link>
            </Button>
          }
        />
      ) : (
        <div className="grid gap-4 sm:grid-cols-2">
          {decks.map((deck) => (
            <Card key={deck.id}>
              <CardHeader className="pb-2">
                <div className="flex items-start justify-between gap-2">
                  <CardTitle className="text-base">{deck.title}</CardTitle>
                  <Badge variant="accent">{deck.card_count} cards</Badge>
                </div>
              </CardHeader>
              <CardContent className="flex items-center justify-between pt-2">
                <span className="text-xs text-[#A1A1AA]">
                  Updated {new Date(deck.updated_at).toLocaleDateString()}
                </span>
                <Button size="sm" asChild>
                  <Link href={`/flashcards/${deck.id}`}>Study Deck</Link>
                </Button>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
