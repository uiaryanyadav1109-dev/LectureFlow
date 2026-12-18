import "server-only";
import { invokeStructuredCompletion, isOpenAIConfigured } from "@/lib/ai/client";
import { buildFlashcardsPrompt } from "@/lib/ai/prompts/flashcards.prompt";
import { FlashcardGenerationOutputSchema } from "@/lib/ai/schemas/flashcards.schema";
import { createClient } from "@/lib/supabase/server";
import { verifySourceReferences } from "@/services/ai/generation-validation.service";
import { loadLectureTranscriptContext } from "@/services/ai/transcript-context.service";
import { retrievePersonalizedContext } from "@/services/memory/memory-retrieval.service";

export async function generateFlashcardsForLecture(params: {
  userId: string;
  lectureId: string;
  cardCount?: number;
  difficulty?: "easy" | "medium" | "hard" | "mixed";
}) {
  if (!isOpenAIConfigured()) {
    throw new Error("OPENAI_API_KEY is not configured on the server.");
  }

  const context = await loadLectureTranscriptContext(params.userId, params.lectureId);
  if (!context) {
    return null;
  }

  const cardCount = Math.min(25, Math.max(3, params.cardCount ?? 10));
  const difficulty = params.difficulty ?? "mixed";

  let personalization = null;
  try {
    personalization = await retrievePersonalizedContext({
      userId: params.userId,
      topic: context.lecture.title,
      task: "Generate flashcards",
    });
  } catch {
    personalization = null;
  }

  const transcriptText = context.isLargeTranscript
    ? context.chunks.slice(0, 2).join("\n\n")
    : context.formattedText;

  const prompts = buildFlashcardsPrompt({
    lectureTitle: context.lecture.title,
    transcriptText,
    cardCount,
    difficulty,
    personalization,
  });

  const res = await invokeStructuredCompletion({
    schema: FlashcardGenerationOutputSchema,
    schemaName: "flashcard_deck_generation",
    ...prompts,
  });

  const supabase = await createClient();

  // Reuse existing AI deck for this lecture or create a new one, preserving user-edited cards
  const { data: existingDeck } = await supabase
    .from("flashcard_decks")
    .select("id")
    .eq("lecture_id", params.lectureId)
    .eq("user_id", params.userId)
    .eq("source_type", "ai_generated")
    .maybeSingle();

  let deckId: string;
  if (existingDeck) {
    deckId = existingDeck.id as string;
    await supabase
      .from("flashcards")
      .delete()
      .eq("deck_id", deckId)
      .eq("user_id", params.userId)
      .eq("is_user_edited", false);
  } else {
    const { data: newDeck, error: deckErr } = await supabase
      .from("flashcard_decks")
      .insert({
        lecture_id: params.lectureId,
        user_id: params.userId,
        title: res.data.deckTitle,
        source_type: "ai_generated",
        card_count: res.data.cards.length,
      })
      .select("id")
      .single();

    if (deckErr || !newDeck) {
      throw new Error("Unable to create flashcard deck.");
    }
    deckId = newDeck.id as string;
  }

  const seenFronts = new Set<string>();
  const cardRows = res.data.cards
    .filter((c) => {
      const key = c.front.trim().toLowerCase();
      if (seenFronts.has(key)) return false;
      seenFronts.add(key);
      return true;
    })
    .map((card) => {
      const verifiedRefs = verifySourceReferences(card.sourceReferences, context.segmentMap);
      return {
        deck_id: deckId,
        user_id: params.userId,
        front: card.front,
        back: card.back,
        hint: card.hint,
        topic_tag: card.topicTag,
        card_type: card.cardType,
        difficulty: card.difficulty,
        source_timestamp: verifiedRefs[0]?.timestampSeconds ?? null,
        source_references: verifiedRefs,
        is_user_edited: false,
      };
    });

  const { error: insertErr } = await supabase.from("flashcards").insert(cardRows);
  if (insertErr) {
    throw new Error("Unable to save generated flashcards.");
  }

  const { count } = await supabase
    .from("flashcards")
    .select("id", { count: "exact", head: true })
    .eq("deck_id", deckId);

  await supabase
    .from("flashcard_decks")
    .update({ card_count: count ?? cardRows.length, title: res.data.deckTitle })
    .eq("id", deckId);

  return {
    deckId,
    title: res.data.deckTitle,
    cardCount: count ?? cardRows.length,
    modelUsed: res.modelUsed,
  };
}
