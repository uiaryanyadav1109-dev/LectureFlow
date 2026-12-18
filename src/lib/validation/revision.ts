import { z } from "zod";

const isoDateRegex = /^\d{4}-\d{2}-\d{2}$/;

export const studyGoalSchema = z
  .object({
    id: z.string().uuid().optional(),
    subjectName: z.string().trim().min(2, "Subject name is required").max(120),
    topics: z
      .array(
        z.object({
          name: z.string().trim().min(1).max(120),
          importance: z.enum(["high", "medium", "low"]).default("medium"),
        })
      )
      .min(1, "Add at least one topic to prepare")
      .max(30),
    examDate: z.string().regex(isoDateRegex, "Use YYYY-MM-DD").nullable().optional(),
    targetCompletionDate: z.string().regex(isoDateRegex, "Use YYYY-MM-DD").nullable().optional(),
    dailyStudyMinutes: z.number().int().min(15).max(480).default(60),
    preferredDays: z.array(z.number().int().min(0).max(6)).min(1, "Select at least one study day"),
    sessionMinutes: z.number().int().min(10).max(180).default(30),
    breakMinutes: z.number().int().min(0).max(60).default(5),
    preferredMethods: z
      .array(
        z.enum([
          "review_notes",
          "revise_concepts",
          "review_flashcards",
          "practice_weak_topics",
          "attempt_quiz",
          "ask_tutor",
          "overdue_revision",
          "self_assessment",
        ])
      )
      .min(1)
      .default(["review_notes", "review_flashcards", "attempt_quiz"]),
    timezone: z.string().trim().min(1).max(64).default("UTC"),
  })
  .refine((data) => data.sessionMinutes <= data.dailyStudyMinutes, {
    message: "Session duration cannot exceed daily available study time",
    path: ["sessionMinutes"],
  })
  .refine(
    (data) =>
      !data.examDate ||
      !data.targetCompletionDate ||
      data.targetCompletionDate <= data.examDate,
    {
      message: "Target completion date cannot be after the examination date",
      path: ["targetCompletionDate"],
    }
  );

export const generateScheduleSchema = z.object({
  goalId: z.string().uuid(),
  daysToSchedule: z.number().int().min(1).max(14).default(7),
});

export const updateRevisionTaskSchema = z.object({
  status: z.enum(["pending", "completed", "skipped", "dismissed"]).optional(),
  scheduledDate: z.string().regex(isoDateRegex).optional(),
  recommendedMinutes: z.number().int().min(5).max(240).optional(),
  priority: z.enum(["high", "medium", "low"]).optional(),
  sortOrder: z.number().int().min(0).max(100).optional(),
});

export const startStudySessionSchema = z.object({
  lectureId: z.string().uuid().nullable().optional(),
  subjectName: z.string().trim().max(120).optional(),
  topicName: z.string().trim().max(120).optional(),
  sessionType: z.enum(["reading", "flashcards", "quiz", "tutor", "revision"]).default("revision"),
});

export const endStudySessionSchema = z.object({
  status: z.enum(["completed", "interrupted"]).default("completed"),
  notes: z.string().trim().max(1000).optional(),
});
