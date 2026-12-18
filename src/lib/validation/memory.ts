import { z } from "zod";
import { ALLOWED_MEMORY_SOURCES, MEMORY_CATEGORIES } from "@/lib/geniffy/config";

export const memoryCategorySchema = z.enum(MEMORY_CATEGORIES);
export const allowedMemorySourceSchema = z.enum(ALLOWED_MEMORY_SOURCES);

export const memoryWriteSchema = z.object({
  category: memoryCategorySchema,
  source: allowedMemorySourceSchema,
  sourceId: z.string().trim().min(1).max(120).optional(),
  topic: z.string().trim().min(1).max(120).optional(),
  title: z.string().trim().min(1).max(140),
  text: z
    .string()
    .trim()
    .min(5, "Memory statement is too short")
    .max(1200, "Memory statement must be 1200 characters or fewer"),
  externalId: z.string().trim().min(1).max(120).optional(),
});

export const memoryPreferencesUpdateSchema = z.object({
  explanationStyle: z.enum([
    "intuitive_analogies",
    "concise_bullet",
    "step_by_step",
    "rigorous_formal",
  ]),
  difficultyLevel: z.enum(["beginner", "intermediate", "advanced"]),
  sessionMinutes: z.number().int().min(5).max(180),
  learningGoals: z
    .array(z.string().trim().min(2).max(140))
    .max(8, "Maximum 8 learning goals allowed"),
  preferredLanguage: z.string().trim().max(40).optional(),
  explicitInstruction: z.string().trim().max(300).optional(),
});

export const memorySearchSchema = z.object({
  query: z.string().trim().min(1, "Search query is required").max(200),
  category: memoryCategorySchema.optional(),
  limit: z.number().int().min(1).max(20).default(8),
});

export const memoryForgetItemSchema = z
  .object({
    memoryId: z.number().int().positive().optional(),
    sourceId: z.string().trim().min(1).max(128).optional(),
  })
  .refine((val) => val.memoryId !== undefined || val.sourceId !== undefined, {
    message: "Either memoryId or sourceId must be provided",
  });

export const forgetAllConfirmSchema = z.object({
  confirm: z.literal("FORGET_ALL"),
});

export const personalizedContextSchema = z.object({
  learner_preferences: z.object({
    explanation_style: z.string(),
    difficulty_level: z.string(),
    session_minutes: z.number().int(),
    programming_language: z.string().optional(),
  }),
  learning_goals: z.array(z.string()),
  relevant_weaknesses: z.array(
    z.object({
      topic: z.string(),
      area: z.string(),
      evidence: z.string(),
    })
  ),
  recommended_approach: z.array(z.string()),
  briefing_summary: z.string().nullable(),
  memory_available: z.boolean(),
});
