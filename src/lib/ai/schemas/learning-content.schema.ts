import { z } from "zod";

export const TopicExtractionOutputSchema = z.object({
  topics: z
    .array(
      z.object({
        title: z.string().describe("Topic name"),
        description: z.string().describe("Short description grounded in transcript"),
        subtopics: z.array(z.string()),
        sourceSegmentIndices: z
          .array(z.number().int().nonnegative())
          .min(1)
          .describe("Exact [seg:N] indices where topic is discussed"),
        startSeconds: z.number().int().nonnegative().nullable(),
        endSeconds: z.number().int().nonnegative().nullable(),
        importanceLevel: z.enum(["high", "medium", "supporting"]),
        importanceEvidence: z
          .string()
          .describe(
            "Transparent evidence from transcript (e.g., repeated discussion, explicit emphasis, core definitions)"
          ),
      })
    )
    .min(2)
    .max(12),
});

export const ChunkDigestOutputSchema = z.object({
  chunkTopics: z.array(z.string()),
  keyPoints: z.array(z.string()),
  definitions: z.array(z.object({ term: z.string(), definition: z.string() })),
  examples: z.array(z.string()),
  segmentRefs: z.array(z.number().int().nonnegative()),
});

export type TopicExtractionOutput = z.infer<typeof TopicExtractionOutputSchema>;
export type ChunkDigestOutput = z.infer<typeof ChunkDigestOutputSchema>;
