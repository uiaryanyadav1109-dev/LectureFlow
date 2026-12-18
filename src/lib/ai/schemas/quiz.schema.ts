import { z } from "zod";
import { SourceReferenceSchema } from "@/lib/ai/schemas/summary.schema";

export const QuizQuestionGenSchema = z.object({
  questionType: z.enum(["mcq", "multi_select", "true_false", "short_answer", "conceptual"]),
  prompt: z.string().min(5).max(500),
  options: z
    .array(z.string())
    .nullable()
    .describe(
      "4 options for mcq/multi_select, ['True','False'] for true_false, null for short_answer/conceptual"
    ),
  correctAnswer: z
    .string()
    .describe(
      "Exact option text for mcq/true_false, comma-joined for multi_select, or model answer"
    ),
  correctAnswers: z
    .array(z.string())
    .nullable()
    .describe("Array of exact correct options for multi_select; null otherwise"),
  explanation: z.string().min(5).max(600),
  difficulty: z.enum(["easy", "medium", "hard"]),
  topicTag: z.string().min(1).max(100),
  marks: z.number().int().min(1).max(5),
  sourceReferences: z.array(SourceReferenceSchema).min(1).max(3),
});

export const QuizGenerationOutputSchema = z.object({
  quizTitle: z.string().min(2).max(140),
  questions: z.array(QuizQuestionGenSchema).min(3).max(20),
});

export const ShortAnswerEvaluationSchema = z.object({
  isCorrect: z.boolean().describe("True if the answer demonstrates core understanding"),
  scoreRatio: z.number().min(0).max(1).describe("0.0 to 1.0 partial credit ratio"),
  feedback: z.string().min(5).max(400).describe("Constructive rubric-based feedback"),
});

export type QuizGenerationOutput = z.infer<typeof QuizGenerationOutputSchema>;
export type ShortAnswerEvaluation = z.infer<typeof ShortAnswerEvaluationSchema>;
