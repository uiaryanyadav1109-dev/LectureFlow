import "server-only";
import { isOpenAIConfigured, mapOpenAIError } from "@/lib/ai/client";
import type { PersonalizedLearningContext } from "@/lib/geniffy/types";
import { createClient } from "@/lib/supabase/server";
import {
  completeGenerationJob,
  createGenerationJob,
  failGenerationJob,
  fetchGeneratedContent,
  fetchGenerationJob,
  saveExtractedTopicsResult,
  saveStructuredNotesResult,
  saveSummaryResult,
  type GenerationType,
} from "@/services/ai/generation-storage.service";
import { generateStructuredNotes } from "@/services/ai/notes.service";
import { generateLectureSummary } from "@/services/ai/summary.service";
import { extractLectureTopics } from "@/services/ai/topic-extraction.service";
import { loadLectureTranscriptContext } from "@/services/ai/transcript-context.service";
import { retrievePersonalizedContext } from "@/services/memory/memory-retrieval.service";

export class GenerationConflictError extends Error {
  constructor(message = "A generation job of this type is already in progress.") {
    super(message);
    this.name = "GenerationConflictError";
  }
}

export class LectureNotFoundError extends Error {
  constructor(message = "Lecture not found.") {
    super(message);
    this.name = "LectureNotFoundError";
  }
}

export async function runGenerationJob(params: {
  userId: string;
  lectureId: string;
  generationType: GenerationType;
}) {
  if (!isOpenAIConfigured()) {
    throw new Error("OPENAI_API_KEY is not configured on the server.");
  }

  const context = await loadLectureTranscriptContext(params.userId, params.lectureId);
  if (!context) {
    throw new LectureNotFoundError();
  }

  const jobLock = await createGenerationJob(params);
  if ("conflict" in jobLock) {
    throw new GenerationConflictError();
  }

  let personalization: PersonalizedLearningContext | null = null;
  let personalizationUsed = false;

  if (params.generationType !== "topics") {
    try {
      personalization = await retrievePersonalizedContext({
        userId: params.userId,
        topic: context.lecture.title,
        task: params.generationType,
      });
      personalizationUsed = personalization.memory_available;
    } catch {
      personalization = null;
      personalizationUsed = false;
    }
  }

  try {
    let modelUsed = "";
    let usage = null;

    if (params.generationType === "short_summary" || params.generationType === "detailed_summary") {
      const length = params.generationType === "short_summary" ? "short" : "detailed";
      const result = await generateLectureSummary({
        context,
        length,
        personalization,
      });
      modelUsed = result.modelUsed;
      usage = result.usage;
      await saveSummaryResult({
        userId: params.userId,
        lectureId: params.lectureId,
        length,
        summary: result.summary,
        modelUsed,
        usage,
      });
    } else if (params.generationType === "notes") {
      const result = await generateStructuredNotes({
        context,
        personalization,
      });
      modelUsed = result.modelUsed;
      usage = result.usage;
      await saveStructuredNotesResult({
        userId: params.userId,
        lectureId: params.lectureId,
        notes: result.notes,
        modelUsed,
      });
    } else {
      const result = await extractLectureTopics({ context });
      modelUsed = result.modelUsed;
      usage = result.usage;
      await saveExtractedTopicsResult({
        userId: params.userId,
        lectureId: params.lectureId,
        extracted: result.extracted,
      });
    }

    await completeGenerationJob({
      userId: params.userId,
      jobId: jobLock.jobId,
      modelUsed,
      personalizationUsed,
      usage,
    });

    return {
      jobId: jobLock.jobId,
      status: "completed" as const,
      modelUsed,
      personalizationUsed,
      usage,
    };
  } catch (err) {
    const mapped = mapOpenAIError(err);
    await failGenerationJob({
      userId: params.userId,
      jobId: jobLock.jobId,
      message: mapped.message,
    });
    throw err;
  }
}

export async function getGeneratedContentForLecture(userId: string, lectureId: string) {
  const supabase = await createClient();
  const { data: lecture } = await supabase
    .from("lectures")
    .select("id")
    .eq("id", lectureId)
    .eq("user_id", userId)
    .maybeSingle();

  if (!lecture) return null;
  return fetchGeneratedContent(userId, lectureId);
}

export async function retryGenerationJob(userId: string, jobId: string) {
  const job = await fetchGenerationJob(userId, jobId);
  if (!job) return null;

  return runGenerationJob({
    userId,
    lectureId: job.lecture_id as string,
    generationType: job.generation_type as GenerationType,
  });
}
