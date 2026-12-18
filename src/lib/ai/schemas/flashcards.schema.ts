import { z } from "zod";
import { SourceReferenceSchema } from "@/lib/ai/schemas/summary.schema";

export const FlashcardItemSchema = z.object({
  front: z.string().min(4).max(300).describe("Clear question, term, or prompt"),
  back: z.string().min(2).max(600).describe("Concise, accurate answer"),
  hint: z.string().max(200).nullable(),
  topicTag: z.string().min(1).max(100),
  cardType: z.enum(["qa", "definition", "concept", "comparison", "formula", "code"]),
  difficulty: z.enum(["easy", "medium", "hard"]),
  sourceReferences: z.array(SourceReferenceSchema).min(1).max(3),
});

export const FlashcardGenerationOutputSchema = z.object({
  deckTitle: z.string().min(2).max(140),
  cards: z.array(FlashcardItemSchema).min(3).max(25),
});

export type FlashcardGenerationOutput = z.infer<typeof FlashcardGenerationOutputSchema>;
