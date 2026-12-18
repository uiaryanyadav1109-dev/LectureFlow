import "server-only";
import type { TokenUsage } from "@/lib/ai/client";
import type { TopicExtractionOutput } from "@/lib/ai/schemas/learning-content.schema";
import type { StructuredNotesOutput } from "@/lib/ai/schemas/notes.schema";
import type {
  DetailedSummaryOutput,
  ShortSummaryOutput,
} from "@/lib/ai/schemas/summary.schema";
import { createClient } from "@/lib/supabase/server";

export type GenerationType = "short_summary" | "detailed_summary" | "notes" | "topics";

export async function createGenerationJob(params: {
  userId: string;
  lectureId: string;
  generationType: GenerationType;
}): Promise<{ jobId: string } | { conflict: true }> {
  const supabase = await createClient();

  const { data: active } = await supabase
    .from("generation_jobs")
    .select("id")
    .eq("lecture_id", params.lectureId)
    .eq("user_id", params.userId)
    .eq("generation_type", params.generationType)
    .in("status", ["pending", "processing"])
    .maybeSingle();

  if (active) {
    return { conflict: true };
  }

  const { data, error } = await supabase
    .from("generation_jobs")
    .insert({
      lecture_id: params.lectureId,
      user_id: params.userId,
      generation_type: params.generationType,
      status: "processing",
    })
    .select("id")
    .single();

  if (error || !data) {
    if (error?.code === "23505") {
      return { conflict: true };
    }
    throw new Error("Unable to create generation job.");
  }

  return { jobId: data.id as string };
}

export async function completeGenerationJob(params: {
  userId: string;
  jobId: string;
  modelUsed: string;
  personalizationUsed: boolean;
  usage: TokenUsage | null;
}) {
  const supabase = await createClient();
  await supabase
    .from("generation_jobs")
    .update({
      status: "completed",
      model_used: params.modelUsed,
      personalization_used: params.personalizationUsed,
      usage_tokens: params.usage,
      error_message: null,
    })
    .eq("id", params.jobId)
    .eq("user_id", params.userId);
}

export async function failGenerationJob(params: {
  userId: string;
  jobId: string;
  message: string;
}) {
  const supabase = await createClient();
  await supabase
    .from("generation_jobs")
    .update({
      status: "failed",
      error_message: params.message.slice(0, 400),
    })
    .eq("id", params.jobId)
    .eq("user_id", params.userId);
}

export async function saveSummaryResult(params: {
  userId: string;
  lectureId: string;
  length: "short" | "detailed";
  summary: ShortSummaryOutput | DetailedSummaryOutput;
  modelUsed: string;
  usage: TokenUsage | null;
}) {
  const supabase = await createClient();

  if (params.length === "short") {
    const shortSum = params.summary as ShortSummaryOutput;
    const { error } = await supabase.from("lecture_summaries").upsert(
      {
        lecture_id: params.lectureId,
        user_id: params.userId,
        summary_length: "short",
        main_topic: shortSum.mainTopic,
        overview: shortSum.overview,
        sections: shortSum.keyIdeas.map((idea) => ({ heading: "Key Idea", summary: idea })),
        key_takeaways: shortSum.keyTakeaways,
        terminology: shortSum.importantTerminology,
        source_references: shortSum.sourceReferences,
        uncovered_note: shortSum.uncoveredNote,
        model_used: params.modelUsed,
        usage_tokens: params.usage,
      },
      { onConflict: "lecture_id,summary_length" }
    );
    if (error) throw new Error("Unable to save short summary.");
    return;
  }

  const detailed = params.summary as DetailedSummaryOutput;
  const { error } = await supabase.from("lecture_summaries").upsert(
    {
      lecture_id: params.lectureId,
      user_id: params.userId,
      summary_length: "detailed",
      main_topic: detailed.mainTopic,
      overview: detailed.introduction,
      sections: detailed.sections,
      key_takeaways: detailed.keyTakeaways,
      terminology: detailed.terminology,
      source_references: [],
      uncovered_note: detailed.uncoveredNote,
      model_used: params.modelUsed,
      usage_tokens: params.usage,
    },
    { onConflict: "lecture_id,summary_length" }
  );
  if (error) throw new Error("Unable to save detailed summary.");
}

export async function saveStructuredNotesResult(params: {
  userId: string;
  lectureId: string;
  notes: StructuredNotesOutput;
  modelUsed: string;
}) {
  const supabase = await createClient();
  const { error } = await supabase.from("learning_notes").upsert(
    {
      lecture_id: params.lectureId,
      user_id: params.userId,
      detailed_summary: params.notes.overview,
      short_summary: params.notes.keyTakeaways,
      topics: params.notes.topics,
      model_used: params.modelUsed,
    },
    { onConflict: "lecture_id" }
  );

  if (error) throw new Error("Unable to save structured notes.");
}

export async function saveExtractedTopicsResult(params: {
  userId: string;
  lectureId: string;
  extracted: TopicExtractionOutput;
}) {
  const supabase = await createClient();
  await supabase
    .from("lecture_topics")
    .delete()
    .eq("lecture_id", params.lectureId)
    .eq("user_id", params.userId);

  const rows = params.extracted.topics.map((t, idx) => ({
    lecture_id: params.lectureId,
    user_id: params.userId,
    topic_index: idx,
    title: t.title,
    description: t.description,
    subtopics: t.subtopics,
    source_segment_indices: t.sourceSegmentIndices,
    start_seconds: t.startSeconds,
    end_seconds: t.endSeconds,
    importance_level: t.importanceLevel,
    importance_evidence: t.importanceEvidence,
  }));

  const { error } = await supabase.from("lecture_topics").insert(rows);
  if (error) throw new Error("Unable to save extracted topics.");
}

export async function fetchGeneratedContent(userId: string, lectureId: string) {
  const supabase = await createClient();

  const [summariesRes, notesRes, topicsRes, jobsRes] = await Promise.all([
    supabase
      .from("lecture_summaries")
      .select("*")
      .eq("lecture_id", lectureId)
      .eq("user_id", userId),
    supabase
      .from("learning_notes")
      .select("*")
      .eq("lecture_id", lectureId)
      .eq("user_id", userId)
      .maybeSingle(),
    supabase
      .from("lecture_topics")
      .select("*")
      .eq("lecture_id", lectureId)
      .eq("user_id", userId)
      .order("topic_index", { ascending: true }),
    supabase
      .from("generation_jobs")
      .select("*")
      .eq("lecture_id", lectureId)
      .eq("user_id", userId)
      .order("created_at", { ascending: false })
      .limit(10),
  ]);

  const summaries = summariesRes.data ?? [];
  return {
    shortSummary: summaries.find((s) => s.summary_length === "short") ?? null,
    detailedSummary: summaries.find((s) => s.summary_length === "detailed") ?? null,
    notes: notesRes.data ?? null,
    topics: topicsRes.data ?? [],
    jobs: jobsRes.data ?? [],
  };
}

export async function fetchGenerationJob(userId: string, jobId: string) {
  const supabase = await createClient();
  const { data } = await supabase
    .from("generation_jobs")
    .select("*")
    .eq("id", jobId)
    .eq("user_id", userId)
    .maybeSingle();

  return data ?? null;
}
