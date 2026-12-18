import "server-only";
import { invokeStructuredCompletion, type TokenUsage } from "@/lib/ai/client";
import { buildNotesPrompts } from "@/lib/ai/prompts/notes.prompt";
import { buildChunkDigestPrompt } from "@/lib/ai/prompts/summary.prompt";
import { ChunkDigestOutputSchema } from "@/lib/ai/schemas/learning-content.schema";
import {
  StructuredNotesOutputSchema,
  type StructuredNotesOutput,
} from "@/lib/ai/schemas/notes.schema";
import type { PersonalizedLearningContext } from "@/lib/geniffy/types";
import { verifyNotesSources } from "@/services/ai/generation-validation.service";
import type { PreparedTranscriptContext } from "@/services/ai/transcript-context.service";

export async function generateStructuredNotes(params: {
  context: PreparedTranscriptContext;
  personalization: PersonalizedLearningContext | null;
}): Promise<{
  notes: StructuredNotesOutput;
  modelUsed: string;
  usage: TokenUsage | null;
}> {
  let transcriptText = params.context.formattedText;
  const usages: Array<TokenUsage | null> = [];

  if (params.context.isLargeTranscript) {
    const digests: string[] = [];
    for (let i = 0; i < params.context.chunks.length; i++) {
      const digestPrompt = buildChunkDigestPrompt({
        lectureTitle: params.context.lecture.title,
        chunkText: params.context.chunks[i],
        chunkIndex: i,
        totalChunks: params.context.chunks.length,
      });
      const chunkRes = await invokeStructuredCompletion({
        schema: ChunkDigestOutputSchema,
        schemaName: "chunk_digest",
        ...digestPrompt,
      });
      usages.push(chunkRes.usage);
      digests.push(
        `[Chunk ${i + 1} | segs: ${chunkRes.data.segmentRefs.join(",")}]\nTopics: ${chunkRes.data.chunkTopics.join(", ")}\nPoints: ${chunkRes.data.keyPoints.join(" | ")}\nDefinitions: ${chunkRes.data.definitions.map((d) => `${d.term}: ${d.definition}`).join("; ")}\nExamples: ${chunkRes.data.examples.join(" | ")}`
      );
    }
    transcriptText = digests.join("\n\n");
  }

  const prompts = buildNotesPrompts({
    lectureTitle: params.context.lecture.title,
    transcriptText,
    personalization: params.personalization,
  });

  const res = await invokeStructuredCompletion({
    schema: StructuredNotesOutputSchema,
    schemaName: "structured_lecture_notes",
    ...prompts,
  });
  usages.push(res.usage);

  const validUsages = usages.filter((u): u is TokenUsage => u !== null);
  const totalUsage =
    validUsages.length > 0
      ? validUsages.reduce(
          (acc, u) => ({
            promptTokens: acc.promptTokens + u.promptTokens,
            completionTokens: acc.completionTokens + u.completionTokens,
            totalTokens: acc.totalTokens + u.totalTokens,
          }),
          { promptTokens: 0, completionTokens: 0, totalTokens: 0 }
        )
      : null;

  return {
    notes: verifyNotesSources(res.data, params.context.segmentMap),
    modelUsed: res.modelUsed,
    usage: totalUsage,
  };
}
