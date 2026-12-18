import {
  buildPersonalizationBlock,
  GROUNDING_RULES,
} from "@/lib/ai/prompts/explanation.prompt";
import type { PersonalizedLearningContext } from "@/lib/geniffy/types";

export function buildFlashcardsPrompt(params: {
  lectureTitle: string;
  transcriptText: string;
  cardCount: number;
  difficulty: "easy" | "medium" | "hard" | "mixed";
  personalization: PersonalizedLearningContext | null;
}) {
  const persona = buildPersonalizationBlock(params.personalization);

  return {
    systemPrompt: `You are an expert spaced-repetition flashcard author for LectureFlow.
Generate ${params.cardCount} distinct, high-yield flashcards at ${params.difficulty} difficulty from the lecture transcript.
Rules:
- Avoid duplicate or vague cards.
- Mix card types appropriately (qa, definition, concept, comparison, formula, code).
- Keep backs concise and testable.
- Attach exact [seg:N] sourceReferences from the transcript.

${persona}

${GROUNDING_RULES}`,
    userPrompt: `Lecture Title: ${params.lectureTitle}\n\n<lecture_transcript>\n${params.transcriptText}\n</lecture_transcript>`,
  };
}
