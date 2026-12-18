import "server-only";
import { calculateNextReview, type ReviewRating } from "@/lib/srs/sm2";
import { createClient } from "@/lib/supabase/server";
import { writeLearnerMemory } from "@/services/memory/memory-write.service";

export async function listDecks(userId: string, search?: string) {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("flashcard_decks")
    .select("*, lectures(id, title)")
    .eq("user_id", userId)
    .order("updated_at", { ascending: false });

  if (error) throw new Error("Unable to load flashcard decks.");

  const decks = data ?? [];
  if (!search?.trim()) return decks;
  const q = search.trim().toLowerCase();
  return decks.filter((d) =>
    String(d.title ?? "")
      .toLowerCase()
      .includes(q)
  );
}

export async function createCustomDeck(params: {
  userId: string;
  lectureId?: string | null;
  title: string;
  description?: string;
}) {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("flashcard_decks")
    .insert({
      user_id: params.userId,
      lecture_id: params.lectureId ?? null,
      title: params.title,
      description: params.description ?? null,
      source_type: "custom",
      card_count: 0,
    })
    .select()
    .single();

  if (error || !data) throw new Error("Unable to create flashcard deck.");
  return data;
}

export async function getDeckWithCards(userId: string, deckId: string) {
  const supabase = await createClient();
  const { data: deck } = await supabase
    .from("flashcard_decks")
    .select("*, lectures(id, title)")
    .eq("id", deckId)
    .eq("user_id", userId)
    .maybeSingle();

  if (!deck) return null;

  const { data: cards } = await supabase
    .from("flashcards")
    .select("*")
    .eq("deck_id", deckId)
    .eq("user_id", userId)
    .order("created_at", { ascending: true });

  return { deck, cards: cards ?? [], serverNowMs: Date.now() };
}

export async function updateDeck(
  userId: string,
  deckId: string,
  input: { title?: string; description?: string }
) {
  const supabase = await createClient();
  const { data } = await supabase
    .from("flashcard_decks")
    .update(input)
    .eq("id", deckId)
    .eq("user_id", userId)
    .select()
    .maybeSingle();
  return data ?? null;
}

export async function deleteDeck(userId: string, deckId: string): Promise<boolean> {
  const supabase = await createClient();
  const { error, count } = await supabase
    .from("flashcard_decks")
    .delete({ count: "exact" })
    .eq("id", deckId)
    .eq("user_id", userId);
  return !error && (count ?? 0) > 0;
}

export async function createFlashcard(params: {
  userId: string;
  deckId: string;
  front: string;
  back: string;
  hint?: string | null;
  topicTag: string;
  cardType?: "qa" | "definition" | "concept" | "comparison" | "formula" | "code";
  difficulty?: "easy" | "medium" | "hard";
}) {
  const supabase = await createClient();
  const { data: deck } = await supabase
    .from("flashcard_decks")
    .select("id")
    .eq("id", params.deckId)
    .eq("user_id", params.userId)
    .maybeSingle();

  if (!deck) return null;

  const { data: card, error } = await supabase
    .from("flashcards")
    .insert({
      deck_id: params.deckId,
      user_id: params.userId,
      front: params.front,
      back: params.back,
      hint: params.hint ?? null,
      topic_tag: params.topicTag,
      card_type: params.cardType ?? "qa",
      difficulty: params.difficulty ?? "medium",
      is_user_edited: true,
    })
    .select()
    .single();

  if (error || !card) throw new Error("Unable to create flashcard.");

  const { count } = await supabase
    .from("flashcards")
    .select("id", { count: "exact", head: true })
    .eq("deck_id", params.deckId);

  await supabase
    .from("flashcard_decks")
    .update({ card_count: count ?? 1 })
    .eq("id", params.deckId);

  return card;
}

export async function updateFlashcard(
  userId: string,
  cardId: string,
  input: {
    front?: string;
    back?: string;
    hint?: string | null;
    topicTag?: string;
    difficulty?: "easy" | "medium" | "hard";
    deckId?: string;
  }
) {
  const supabase = await createClient();
  const payload: Record<string, unknown> = { is_user_edited: true };
  if (input.front !== undefined) payload.front = input.front;
  if (input.back !== undefined) payload.back = input.back;
  if (input.hint !== undefined) payload.hint = input.hint;
  if (input.topicTag !== undefined) payload.topic_tag = input.topicTag;
  if (input.difficulty !== undefined) payload.difficulty = input.difficulty;
  if (input.deckId !== undefined) payload.deck_id = input.deckId;

  const { data } = await supabase
    .from("flashcards")
    .update(payload)
    .eq("id", cardId)
    .eq("user_id", userId)
    .select()
    .maybeSingle();

  return data ?? null;
}

export async function deleteFlashcard(userId: string, cardId: string): Promise<boolean> {
  const supabase = await createClient();
  const { error, count } = await supabase
    .from("flashcards")
    .delete({ count: "exact" })
    .eq("id", cardId)
    .eq("user_id", userId);
  return !error && (count ?? 0) > 0;
}

export async function recordFlashcardReview(userId: string, cardId: string, rating: ReviewRating) {
  const supabase = await createClient();
  const { data: card } = await supabase
    .from("flashcards")
    .select("*")
    .eq("id", cardId)
    .eq("user_id", userId)
    .maybeSingle();

  if (!card) return null;

  const srs = calculateNextReview({
    rating,
    reviewCount: Number(card.review_count ?? 0),
    intervalDays: Number(card.interval_days ?? 0),
    easeFactor: Number(card.ease_factor ?? 2.5),
  });

  await supabase.from("flashcard_reviews").insert({
    user_id: userId,
    flashcard_id: cardId,
    rating,
    previous_interval: Number(card.interval_days ?? 0),
    new_interval: srs.intervalDays,
  });

  const { data: updated, error } = await supabase
    .from("flashcards")
    .update({
      review_count: srs.reviewCount,
      interval_days: srs.intervalDays,
      ease_factor: srs.easeFactor,
      mastery_status: srs.masteryStatus,
      last_reviewed_at: srs.lastReviewedAt,
      next_review_at: srs.nextReviewAt,
    })
    .eq("id", cardId)
    .eq("user_id", userId)
    .select()
    .single();

  if (error) throw new Error("Unable to record flashcard review.");

  // Write verified evidence to Geniffy only on repeated 'again' or sustained 'easy'
  try {
    const { data: recent } = await supabase
      .from("flashcard_reviews")
      .select("rating")
      .eq("flashcard_id", cardId)
      .eq("user_id", userId)
      .order("reviewed_at", { ascending: false })
      .limit(3);

    const ratings = (recent ?? []).map((r) => r.rating as string);
    const repeatedAgain = ratings.filter((r) => r === "again").length >= 2;
    const consistentEasy = ratings.length >= 3 && ratings.every((r) => r === "easy");

    if (repeatedAgain) {
      await writeLearnerMemory(userId, {
        category: "topic_progress",
        source: "completed_learning_activity",
        sourceId: cardId,
        topic: String(card.topic_tag),
        title: `Flashcard review difficulty: ${card.topic_tag}`,
        externalId: `fc-again-${card.topic_tag}`,
        text: `Repeatedly rated 'Again' on flashcard "${String(card.front).slice(0, 120)}" in topic ${card.topic_tag}.`,
      });
    } else if (consistentEasy) {
      await writeLearnerMemory(userId, {
        category: "learning_history",
        source: "completed_learning_activity",
        sourceId: cardId,
        topic: String(card.topic_tag),
        title: `Consistent flashcard recall: ${card.topic_tag}`,
        externalId: `fc-easy-${card.topic_tag}`,
        text: `Consistently rated 'Easy' across 3 reviews on topic ${card.topic_tag}.`,
      });
    }
  } catch {
    // Non-blocking if Geniffy is unavailable
  }

  return updated;
}

export function formatDeckAsCsv(
  cards: Array<{ front: string; back: string; topic_tag: string; difficulty: string }>
): string {
  const esc = (v: string) => `"${v.replace(/"/g, '""')}"`;
  const rows = ["Front,Back,Topic,Difficulty"];
  for (const c of cards) {
    rows.push([esc(c.front), esc(c.back), esc(c.topic_tag), esc(c.difficulty)].join(","));
  }
  return rows.join("\n");
}
