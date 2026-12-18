import { z } from "zod";

export const SourceReferenceSchema = z.object({
  segmentIndex: z
    .number()
    .int()
    .nonnegative()
    .describe("Exact 0-based [seg:N] index from transcript"),
  timestampSeconds: z
    .number()
    .int()
    .nonnegative()
    .nullable()
    .describe("Start timestamp in seconds if present"),
  quoteSnippet: z.string().min(1).max(200).describe("Brief supporting phrase from the segment"),
});

export const ShortSummaryOutputSchema = z.object({
  mainTopic: z.string().describe("Primary subject of the lecture"),
  overview: z.string().describe("Concise 2-3 sentence lecture overview"),
  keyIdeas: z.array(z.string()).min(3).max(8).describe("Most important ideas from the lecture"),
  keyTakeaways: z.array(z.string()).min(3).max(6).describe("Actionable revision takeaways"),
  importantTerminology: z
    .array(
      z.object({
        term: z.string(),
        meaning: z.string(),
      })
    )
    .max(10),
  sourceReferences: z.array(SourceReferenceSchema).min(1).max(8),
  uncoveredNote: z
    .string()
    .nullable()
    .describe("Note if transcript lacked expected detail or context"),
});

export const DetailedSummaryOutputSchema = z.object({
  mainTopic: z.string(),
  introduction: z.string().describe("Structured lecture introduction"),
  sections: z
    .array(
      z.object({
        heading: z.string(),
        summary: z.string().describe("Detailed explanation grounded in transcript"),
        subtopics: z.array(z.string()),
        examplesFromLecture: z.array(z.string()),
        conceptRelationships: z.string().nullable(),
        supplementaryContext: z
          .string()
          .nullable()
          .describe("Optional clarifying context beyond lecture, clearly separated"),
        sourceReferences: z.array(SourceReferenceSchema).min(1).max(6),
      })
    )
    .min(2)
    .max(10),
  keyTakeaways: z.array(z.string()).min(3).max(8),
  terminology: z
    .array(
      z.object({
        term: z.string(),
        meaning: z.string(),
      })
    )
    .max(15),
  uncoveredNote: z.string().nullable(),
});

export type SourceReference = z.infer<typeof SourceReferenceSchema>;
export type ShortSummaryOutput = z.infer<typeof ShortSummaryOutputSchema>;
export type DetailedSummaryOutput = z.infer<typeof DetailedSummaryOutputSchema>;
