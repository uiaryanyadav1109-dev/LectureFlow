import { z } from "zod";

export const youtubeMetadataSchema = z.object({
  youtubeUrl: z.string().trim().url("Please enter a valid YouTube URL"),
});

export const createLectureSchema = z.object({
  title: z.string().trim().min(2, "Title must be at least 2 characters").max(200).optional(),
  sourceKind: z.enum(["youtube", "transcript_file", "pasted_notes"]),
  youtubeUrl: z.string().trim().url("Invalid YouTube URL").optional(),
});

export const pastedNotesSchema = z.object({
  sourceType: z.literal("pasted_notes"),
  text: z
    .string()
    .trim()
    .min(50, "Notes must be at least 50 characters")
    .max(250_000, "Notes exceed 250,000 characters"),
});

export const renameLectureSchema = z.object({
  title: z
    .string()
    .trim()
    .min(2, "Title must be at least 2 characters")
    .max(200, "Title must be 200 characters or fewer"),
});
