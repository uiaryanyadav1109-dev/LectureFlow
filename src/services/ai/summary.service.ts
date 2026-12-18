import "server-only";
import { invokeStructuredCompletion, type TokenUsage } from "@/lib/ai/client";
import { buildChunkDigestPrompt, buildSummaryPrompts } from "@/lib/ai/prompts/summary.prompt";
import { ChunkDigestOutputSchema } from "@/lib/ai/schemas/learning-content.schema";
import {
  DetailedSummaryOutputSchema,
  ShortSummaryOutputSchema,
  type DetailedSummaryOutput,
  type ShortSummaryOutput,
} from "@/lib/ai/schemas/summary.schema";
import type { PersonalizedLearningContext } from "@/lib/geniffy/types";
import {
  verifyDetailedSummarySources,
  verifyShortSummarySources,
} from "@/services/ai/generation-validation.service";
import type { PreparedTranscriptContext } from "@/services/ai/transcript-context.service";

function mergeUsage(list: Array<TokenUsage | null>): TokenUsage | null {
  const valid = list.filter((u): u is TokenUsage => u !== null);
  if (valid.length === 0) return null;
  return valid.reduce(
    (acc, u) => ({
      promptTokens: acc.promptTokens + u.promptTokens,
      completionTokens: acc.completionTokens + u.completionTokens,
      totalTokens: acc.totalTokens + u.totalTokens,
    }),
    { promptTokens: 0, completionTokens: 0, totalTokens: 0 }
  );
}

async function prepareTranscriptInputForSynthesis(
  ctx: PreparedTranscriptContext
): Promise<{ text: string; intermediateUsage: Array<TokenUsage | null> }> {
  if (!ctx.isLargeTranscript) {
    return { text: ctx.formattedText, intermediateUsage: [] };
  }

  const intermediateUsage: Array<TokenUsage | null> = [];
  const digests: string[] = [];

  for (let i = 0; i < ctx.chunks.length; i++) {
    const prompt = buildChunkDigestPrompt({
      lectureTitle: ctx.lecture.title,
      chunkText: ctx.chunks[i],
      chunkIndex: i,
      totalChunks: ctx.chunks.length,
    });
    const res = await invokeStructuredCompletion({
      schema: ChunkDigestOutputSchema,
      schemaName: "chunk_digest",
      ...prompt,
    });
    intermediateUsage.push(res.usage);
    digests.push(
      `[Chunk ${i + 1} | segs: ${res.data.segmentRefs.join(",")}]\nTopics: ${res.data.chunkTopics.join(", ")}\nPoints: ${res.data.keyPoints.join(" | ")}\nDefinitions: ${res.data.definitions.map((d) => `${d.term}: ${d.definition}`).join("; ")}\nExamples: ${res.data.examples.join(" | ")}`
    );
  }

  return { text: digests.join("\n\n"), intermediateUsage };
}

export async function generateLectureSummary(params: {
  context: PreparedTranscriptContext;
  length: "short" | "detailed";
  personalization: PersonalizedLearningContext | null;
}): Promise<{
  summary: ShortSummaryOutput | DetailedSummaryOutput;
  modelUsed: string;
  usage: TokenUsage | null;
}> {
  const { text, intermediateUsage } = await prepareTranscriptInputForSynthesis(params.context);
  const prompts = buildSummaryPrompts({
    lectureTitle: params.context.lecture.title,
    length: params.length,
    transcriptText: text,
    personalization: params.personalization,
  });

  if (params.length === "short") {
    const res = await invokeStructuredCompletion({
      schema: ShortSummaryOutputSchema,
      schemaName: "short_lecture_summary",
      ...prompts,
    });
    return {
      summary: verifyShortSummarySources(res.data, params.context.segmentMap),
      modelUsed: res.modelUsed,
      usage: mergeUsage([...intermediateUsage, res.usage]),
    };
  }

  const res = await invokeStructuredCompletion({
    schema: DetailedSummaryOutputSchema,
    schemaName: "detailed_lecture_summary",
    ...prompts,
  });
  return {
    summary: verifyDetailedSummarySources(res.data, params.context.segmentMap),
    modelUsed: res.modelUsed,
    usage: mergeUsage([...intermediateUsage, res.usage]),
  };
}
