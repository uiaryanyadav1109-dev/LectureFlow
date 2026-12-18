import {
  buildPersonalizationBlock,
  GROUNDING_RULES,
} from "@/lib/ai/prompts/explanation.prompt";
import type { PersonalizedLearningContext } from "@/lib/geniffy/types";

export function buildNotesPrompts(params: {
  lectureTitle: string;
  transcriptText: string;
  personalization: PersonalizedLearningContext | null;
}) {
  const persona = buildPersonalizationBlock(params.personalization);

  return {
    systemPrompt: `You are an expert EdTech note-taker for LectureFlow.
Create structured, topic-wise learning notes including definitions, step-by-step explanations, lecture examples, formulas (only if stated), important points, and common mistakes mentioned by the lecturer.
Do not attribute invented formulas or examples to the lecturer; use supplementaryExplanation only for clearly separated clarifying context.

${persona}

${GROUNDING_RULES}`,
    userPrompt: `Lecture Title: ${params.lectureTitle}\n\n<lecture_transcript>\n${params.transcriptText}\n</lecture_transcript>`,
  };
}

export function buildTopicsPrompts(params: {
  lectureTitle: string;
  transcriptText: string;
}) {
  return {
    systemPrompt: `You are an expert curriculum analyst for LectureFlow.
Extract the main topics and subtopics discussed in the lecture. For each topic, list exact [seg:N] indices, start/end timestamps if available, and provide transparent importanceEvidence explaining why the topic is high, medium, or supporting importance (e.g., repeated discussion, explicit emphasis, core definitions).

${GROUNDING_RULES}`,
    userPrompt: `Lecture Title: ${params.lectureTitle}\n\n<lecture_transcript>\n${params.transcriptText}\n</lecture_transcript>`,
  };
}
