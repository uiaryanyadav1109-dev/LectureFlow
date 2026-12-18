import { z } from "zod";
import { SourceReferenceSchema } from "@/lib/ai/schemas/summary.schema";

export const StructuredNotesOutputSchema = z.object({
  title: z.string().describe("Lecture title"),
  overview: z.string().describe("Concise overview of the lecture notes"),
  topics: z
    .array(
      z.object({
        title: z.string(),
        explanation: z.string().describe("Step-by-step explanation grounded in the lecture"),
        definitions: z.array(
          z.object({
            term: z.string(),
            definition: z.string(),
          })
        ),
        examples: z.array(z.string()).describe("Examples explicitly mentioned in the lecture"),
        formulas: z.array(z.string()).describe("Formulas mentioned in the lecture, if any"),
        importantPoints: z.array(z.string()),
        commonMistakes: z.array(z.string()).describe("Mistakes or pitfalls noted by lecturer"),
        supplementaryExplanation: z
          .string()
          .nullable()
          .describe("Optional extra clarification beyond the lecture, clearly labeled"),
        sourceReferences: z.array(SourceReferenceSchema).min(1).max(6),
      })
    )
    .min(2)
    .max(10),
  keyTakeaways: z.array(z.string()).min(3).max(8),
});

export type StructuredNotesOutput = z.infer<typeof StructuredNotesOutputSchema>;
