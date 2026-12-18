"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  ArrowRight,
  Download,
  Layers,
  Plus,
  RotateCw,
  Shuffle,
  Trash2,
} from "lucide-react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { Input } from "@/components/ui/input";
import { Progress } from "@/components/ui/progress";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Textarea } from "@/components/ui/textarea";
import type { ReviewRating } from "@/lib/srs/sm2";

export interface FlashcardRecord {
  id: string;
  deck_id: string;
  front: string;
  back: string;
  hint: string | null;
  topic_tag: string;
  card_type: string;
  difficulty: "easy" | "medium" | "hard";
  mastery_status: "unseen" | "review" | "known";
  next_review_at: string | null;
  interval_days: number;
}

export function FlashcardStudyClient({
  deck,
  initialCards,
  serverNowMs,
}: {
  deck: { id: string; title: string };
  initialCards: FlashcardRecord[];
  serverNowMs: number;
}) {
  const router = useRouter();
  const [cards, setCards] = React.useState<FlashcardRecord[]>(initialCards);
  const [studyMode, setStudyMode] = React.useState<"all" | "unseen" | "due" | "hard">("all");
  const [index, setIndex] = React.useState(0);
  const [flipped, setFlipped] = React.useState(false);
  const startedAtRef = React.useRef<number | null>(null);
  const [sessionStats, setSessionStats] = React.useState({
    studied: 0,
    easy: 0,
    needsPractice: 0,
    elapsedSeconds: 0,
  });
  const [sessionDone, setSessionDone] = React.useState(false);

  // Add custom card form
  const [front, setFront] = React.useState("");
  const [back, setBack] = React.useState("");
  const [topicTag, setTopicTag] = React.useState("General");

  const filteredCards = React.useMemo(() => {
    return cards.filter((c) => {
      if (studyMode === "unseen") return c.mastery_status === "unseen";
      if (studyMode === "due")
        return !c.next_review_at || new Date(c.next_review_at).getTime() <= serverNowMs;
      if (studyMode === "hard") return c.difficulty === "hard";
      return true;
    });
  }, [cards, studyMode, serverNowMs]);

  const currentCard = filteredCards[index] ?? null;

  React.useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      if (e.code === "Space") {
        e.preventDefault();
        setFlipped((f) => !f);
      } else if (e.code === "ArrowRight" && index < filteredCards.length - 1) {
        setIndex((i) => i + 1);
        setFlipped(false);
      } else if (e.code === "ArrowLeft" && index > 0) {
        setIndex((i) => i - 1);
        setFlipped(false);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [index, filteredCards.length]);

  function handleShuffle() {
    setCards((prev) => [...prev].sort(() => Math.random() - 0.5));
    setIndex(0);
    setFlipped(false);
    toast.success("Study order shuffled");
  }

  async function handleRate(rating: ReviewRating) {
    if (!currentCard) return;
    if (startedAtRef.current === null) {
      startedAtRef.current = Date.now();
    }
    const res = await fetch(`/api/flashcards/${currentCard.id}/review`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ rating }),
    });
    const payload = await res.json().catch(() => null);
    if (!res.ok) {
      toast.error(payload?.error?.message ?? "Unable to save review.");
      return;
    }

    const updated = payload.data.card as FlashcardRecord;
    setCards((prev) => prev.map((c) => (c.id === updated.id ? updated : c)));
    const elapsedSeconds = Math.max(
      1,
      Math.round((Date.now() - (startedAtRef.current ?? Date.now())) / 1000)
    );
    setSessionStats((prev) => ({
      studied: prev.studied + 1,
      easy: prev.easy + (rating === "easy" ? 1 : 0),
      needsPractice: prev.needsPractice + (rating === "again" || rating === "hard" ? 1 : 0),
      elapsedSeconds,
    }));

    if (index + 1 >= filteredCards.length) {
      setSessionDone(true);
    } else {
      setIndex((i) => i + 1);
      setFlipped(false);
    }
  }

  async function handleAddCard(e: React.FormEvent) {
    e.preventDefault();
    const res = await fetch("/api/flashcards", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        deckId: deck.id,
        front,
        back,
        topicTag,
      }),
    });
    const payload = await res.json().catch(() => null);
    if (!res.ok) {
      toast.error(payload?.error?.message ?? "Unable to add card.");
      return;
    }
    setCards((prev) => [...prev, payload.data.card]);
    setFront("");
    setBack("");
    toast.success("Card added");
    router.refresh();
  }

  async function handleDeleteCard(cardId: string) {
    const res = await fetch(`/api/flashcards/${cardId}`, { method: "DELETE" });
    if (!res.ok) {
      toast.error("Unable to delete card.");
      return;
    }
    setCards((prev) => prev.filter((c) => c.id !== cardId));
    toast.success("Card deleted");
  }

  function exportCsv() {
    const esc = (v: string) => `"${v.replace(/"/g, '""')}"`;
    const rows = ["Front,Back,Topic,Difficulty"];
    cards.forEach((c) =>
      rows.push([esc(c.front), esc(c.back), esc(c.topic_tag), esc(c.difficulty)].join(","))
    );
    const blob = new Blob([rows.join("\n")], { type: "text/csv;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${deck.title.replace(/[^a-z0-9]+/gi, "-").toLowerCase()}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  }

  return (
    <Tabs defaultValue="study">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <TabsList>
          <TabsTrigger value="study">Study Mode ({filteredCards.length})</TabsTrigger>
          <TabsTrigger value="manage">Manage Cards ({cards.length})</TabsTrigger>
        </TabsList>
        <div className="flex items-center gap-2">
          <Button variant="outline" size="sm" onClick={handleShuffle}>
            <Shuffle className="h-3.5 w-3.5" />
            Shuffle
          </Button>
          <Button variant="outline" size="sm" onClick={exportCsv}>
            <Download className="h-3.5 w-3.5" />
            Export CSV
          </Button>
        </div>
      </div>

      <TabsContent value="study" className="space-y-5">
        <div className="flex flex-wrap gap-2">
          {(["all", "unseen", "due", "hard"] as const).map((mode) => (
            <Button
              key={mode}
              size="sm"
              variant={studyMode === mode ? "default" : "outline"}
              onClick={() => {
                setStudyMode(mode);
                setIndex(0);
                setFlipped(false);
                setSessionDone(false);
              }}
            >
              {mode === "all"
                ? "All Cards"
                : mode === "unseen"
                  ? "Unseen"
                  : mode === "due"
                    ? "Due for Review"
                    : "Difficult"}
            </Button>
          ))}
        </div>

        {filteredCards.length === 0 ? (
          <EmptyState
            icon={Layers}
            title="No cards match this filter"
            description="Switch study mode or add new cards in Manage Cards."
          />
        ) : sessionDone ? (
          <Card>
            <CardHeader>
              <CardTitle>Study Session Complete</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3 text-sm">
              <p>Cards studied: {sessionStats.studied}</p>
              <p className="text-[#22C55E]">Rated Easy: {sessionStats.easy}</p>
              <p className="text-[#F59E0B]">Needing more practice: {sessionStats.needsPractice}</p>
              <p className="text-[#A1A1AA]">
                Time spent: {Math.max(1, sessionStats.elapsedSeconds)}s
              </p>
              <Button
                onClick={() => {
                  setIndex(0);
                  setFlipped(false);
                  setSessionDone(false);
                }}
              >
                Study Again
              </Button>
            </CardContent>
          </Card>
        ) : (
          currentCard && (
            <div className="space-y-4">
              <div className="flex items-center justify-between text-xs text-[#A1A1AA]">
                <span>
                  Card {index + 1} of {filteredCards.length}
                </span>
                <span>Press Space to flip</span>
              </div>
              <Progress value={((index + 1) / filteredCards.length) * 100} />

              <button
                type="button"
                aria-pressed={flipped}
                aria-label={flipped ? "Show question side" : "Reveal answer side"}
                onClick={() => setFlipped((f) => !f)}
                className="lf-perspective block w-full cursor-pointer text-left focus-visible:outline-none"
              >
                <div
                  data-flipped={flipped ? "true" : "false"}
                  className="lf-flip-card min-h-[240px] w-full"
                >
                  <Card className="lf-flip-face absolute inset-0 flex min-h-[240px] flex-col items-center justify-center border-[#27272A] transition-colors hover:border-[#A3E635]/50">
                    <CardContent className="flex flex-col items-center justify-center p-8 text-center">
                      <div className="mb-3 flex gap-2">
                        <Badge variant="accent">{currentCard.topic_tag}</Badge>
                        <Badge variant="outline">{currentCard.difficulty}</Badge>
                      </div>
                      <p className="text-lg font-medium text-[#FAFAFA]">{currentCard.front}</p>
                      <span className="mt-4 flex items-center gap-1.5 text-xs text-[#A1A1AA]">
                        <RotateCw className="h-3.5 w-3.5" />
                        Click or press Space to reveal answer
                      </span>
                    </CardContent>
                  </Card>

                  <Card className="lf-flip-face lf-flip-back absolute inset-0 flex min-h-[240px] flex-col items-center justify-center border-[#A3E635]/40 bg-[#18181B]">
                    <CardContent className="flex flex-col items-center justify-center p-8 text-center">
                      <div className="mb-3 flex gap-2">
                        <Badge variant="accent">{currentCard.topic_tag}</Badge>
                        <Badge variant="success">Answer</Badge>
                      </div>
                      <p className="text-lg font-medium text-[#FAFAFA]">{currentCard.back}</p>
                      <span className="mt-4 flex items-center gap-1.5 text-xs text-[#A1A1AA]">
                        <RotateCw className="h-3.5 w-3.5" />
                        Click or press Space to flip back
                      </span>
                    </CardContent>
                  </Card>
                </div>
              </button>

              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex gap-2">
                  <Button
                    variant="outline"
                    size="sm"
                    disabled={index === 0}
                    onClick={() => {
                      setIndex((i) => i - 1);
                      setFlipped(false);
                    }}
                  >
                    <ArrowLeft className="h-4 w-4" />
                    Prev
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    disabled={index + 1 >= filteredCards.length}
                    onClick={() => {
                      setIndex((i) => i + 1);
                      setFlipped(false);
                    }}
                  >
                    Next
                    <ArrowRight className="h-4 w-4" />
                  </Button>
                </div>

                {flipped && (
                  <div className="flex flex-wrap gap-2">
                    <Button size="sm" variant="destructive" onClick={() => handleRate("again")}>
                      Again
                    </Button>
                    <Button size="sm" variant="secondary" onClick={() => handleRate("hard")}>
                      Hard
                    </Button>
                    <Button size="sm" variant="outline" onClick={() => handleRate("good")}>
                      Good
                    </Button>
                    <Button size="sm" onClick={() => handleRate("easy")}>
                      Easy
                    </Button>
                  </div>
                )}
              </div>
            </div>
          )
        )}
      </TabsContent>

      <TabsContent value="manage" className="space-y-6">
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Add Custom Flashcard</CardTitle>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleAddCard} className="space-y-3">
              <Input
                value={front}
                onChange={(e) => setFront(e.target.value)}
                placeholder="Front (Question / Term)"
                required
              />
              <Textarea
                value={back}
                onChange={(e) => setBack(e.target.value)}
                placeholder="Back (Answer / Explanation)"
                rows={3}
                required
              />
              <div className="flex gap-2">
                <Input
                  value={topicTag}
                  onChange={(e) => setTopicTag(e.target.value)}
                  placeholder="Topic tag"
                  required
                />
                <Button type="submit">
                  <Plus className="h-4 w-4" />
                  Add Card
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>

        <div className="space-y-3">
          {cards.map((c) => (
            <Card key={c.id}>
              <CardContent className="flex items-start justify-between gap-4 p-4">
                <div className="space-y-1">
                  <p className="text-sm font-semibold text-[#FAFAFA]">{c.front}</p>
                  <p className="text-sm text-[#A1A1AA]">{c.back}</p>
                  <div className="flex gap-2 pt-1">
                    <Badge variant="outline">{c.topic_tag}</Badge>
                    <Badge variant="outline">Interval: {c.interval_days}d</Badge>
                  </div>
                </div>
                <Button
                  size="sm"
                  variant="ghost"
                  className="text-[#EF4444]"
                  onClick={() => handleDeleteCard(c.id)}
                >
                  <Trash2 className="h-4 w-4" />
                </Button>
              </CardContent>
            </Card>
          ))}
        </div>
      </TabsContent>
    </Tabs>
  );
}
