import { z } from "zod";
import { MAX_TUTOR_MESSAGE_CHARS, TEACHING_MODES } from "@/lib/tutor/tutor-config";

export const teachingModeSchema = z.enum(TEACHING_MODES);

export const createConversationSchema = z.object({
  lectureId: z.string().uuid().nullable().optional(),
  title: z.string().trim().min(1).max(140).optional(),
  teachingMode: teachingModeSchema.default("standard"),
});

export const updateConversationSchema = z.object({
  title: z.string().trim().min(1).max(140).optional(),
  teachingMode: teachingModeSchema.optional(),
  lectureId: z.string().uuid().nullable().optional(),
});

export const sendTutorMessageSchema = z.object({
  content: z
    .string()
    .trim()
    .min(1, "Message cannot be empty")
    .max(MAX_TUTOR_MESSAGE_CHARS, `Message must be ${MAX_TUTOR_MESSAGE_CHARS} characters or fewer`),
  programmingLanguage: z.string().trim().max(30).optional(),
  topicFilter: z.string().trim().max(100).optional(),
});

export const tutorFeedbackSchema = z.object({
  kind: z.enum(["preference", "goal", "struggle"]),
  statement: z.string().trim().min(4).max(300),
  topic: z.string().trim().max(100).optional(),
});

export interface VerifiedTutorSource {
  lecture_id: string;
  lecture_title: string;
  segment_id: string;
  segment_index: number;
  timestamp_seconds: number | null;
  excerpt: string;
}
