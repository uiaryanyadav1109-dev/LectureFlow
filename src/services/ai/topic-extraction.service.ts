import "server-only";
import { invokeStructuredCompletion, type TokenUsage } from "@/lib/ai/client";
import { buildTopicsPrompts } from "@/lib/ai/prompts/notes.prompt";
import {
  TopicExtractionOutputSchema,
  type TopicExtractionOutput,
} from "@/lib/ai/schemas/learning-content.schema";
import { verifyExtractedTopics } from "@/services/ai/generation-validation.service";
import type { PreparedTranscriptContext } from "@/services/ai/transcript-context.service";

export async function extractLectureTopics(params: {
  context: PreparedTranscriptContext;
}): Promise<{
  extracted: TopicExtractionOutput;
  modelUsed: string;
  usage: TokenUsage | null;
}> {
  const input = params.context.isLargeTranscript
    ? params.context.chunks.slice(0, 2).join("\n\n")
    : params.context.formattedText;

  const prompts = buildTopicsPrompts({
    lectureTitle: params.context.lecture.title,
    transcriptText: input,
  });

  const res = await invokeStructuredCompletion({
    schema: TopicExtractionOutputSchema,
    schemaName: "lecture_topics_extraction",
    ...prompts,
  });

  return {
    extracted: verifyExtractedTopics(res.data, params.context.segmentMap),
    modelUsed: res.modelUsed,
    usage: res.usage,
  };
}
