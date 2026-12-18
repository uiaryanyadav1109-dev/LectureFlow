import {
  buildPersonalizationBlock,
  GROUNDING_RULES,
} from "@/lib/ai/prompts/explanation.prompt";
import type { PersonalizedLearningContext } from "@/lib/geniffy/types";

export function buildChunkDigestPrompt(params: {
  lectureTitle: string;
  chunkText: string;
  chunkIndex: number;
  totalChunks: number;
}) {
  return {
    systemPrompt: `You are extracting an accurate intermediate digest from chunk ${params.chunkIndex + 1} of ${params.totalChunks} of a lecture titled "${params.lectureTitle}".
${GROUNDING_RULES}`,
    userPrompt: `<lecture_transcript>\n${params.chunkText}\n</lecture_transcript>`,
  };
}

export function buildSummaryPrompts(params: {
  lectureTitle: string;
  length: "short" | "detailed";
  transcriptText: string;
  personalization: PersonalizedLearningContext | null;
}) {
  const persona = buildPersonalizationBlock(params.personalization);
  const taskDescription =
    params.length === "short"
      ? "Produce a concise, high-yield short lecture summary covering the main topic, overview, key ideas, takeaways, and terminology."
      : "Produce a comprehensive, well-structured detailed lecture summary with introduction, main topic sections, subtopics, lecture examples, concept relationships, terminology, and key takeaways.";

  return {
    systemPrompt: `You are an expert EdTech learning designer for LectureFlow.
${taskDescription}

${persona}

${GROUNDING_RULES}`,
    userPrompt: `Lecture Title: ${params.lectureTitle}\n\n<lecture_transcript>\n${params.transcriptText}\n</lecture_transcript>`,
  };
}
