import "server-only";
import { createClient } from "@/lib/supabase/server";
import { parseAndNormalizeTranscript } from "@/lib/transcripts/normalize";
import type { TranscriptSourceType } from "@/lib/transcripts/types";
import {
  detectTranscriptType,
  sanitizeFilename,
  validateTranscriptContent,
} from "@/lib/transcripts/validation";
import { fetchYouTubeMetadata } from "@/lib/youtube/metadata";
import type { Lecture } from "@/types/database";

const STORAGE_BUCKET = "lecture-sources";

export async function listUserLectures(userId: string): Promise<Lecture[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("lectures")
    .select("*")
    .eq("user_id", userId)
    .order("created_at", { ascending: false });

  if (error) {
    throw new Error("Unable to load lectures.");
  }

  return (data ?? []) as Lecture[];
}

export async function getLectureDetail(userId: string, lectureId: string) {
  const supabase = await createClient();
  const { data: lecture, error } = await supabase
    .from("lectures")
    .select("*")
    .eq("id", lectureId)
    .eq("user_id", userId)
    .maybeSingle();

  if (error || !lecture) {
    return null;
  }

  const [sourcesRes, segmentsRes] = await Promise.all([
    supabase
      .from("lecture_sources")
      .select("*")
      .eq("lecture_id", lectureId)
      .eq("user_id", userId)
      .order("created_at", { ascending: false }),
    supabase
      .from("transcript_segments")
      .select("id, segment_index, start_seconds, end_seconds, speaker, content")
      .eq("lecture_id", lectureId)
      .eq("user_id", userId)
      .order("segment_index", { ascending: true })
      .limit(500),
  ]);

  return {
    lecture: lecture as Lecture,
    sources: sourcesRes.data ?? [],
    segments: segmentsRes.data ?? [],
  };
}

export async function getLectureTranscript(userId: string, lectureId: string) {
  const detail = await getLectureDetail(userId, lectureId);
  if (!detail) return null;

  const latestSource = detail.sources[0] as { storage_path?: string | null } | undefined;
  let signedDownloadUrl: string | null = null;

  if (latestSource?.storage_path) {
    try {
      const supabase = await createClient();
      const { data } = await supabase.storage
        .from(STORAGE_BUCKET)
        .createSignedUrl(latestSource.storage_path, 300);
      signedDownloadUrl = data?.signedUrl ?? null;
    } catch {
      signedDownloadUrl = null;
    }
  }

  return {
    lectureId: detail.lecture.id,
    status: detail.lecture.status,
    segments: detail.segments,
    signedDownloadUrl,
  };
}

export async function createLecture(
  userId: string,
  input: {
    title?: string;
    sourceKind: "youtube" | "transcript_file" | "pasted_notes";
    youtubeUrl?: string;
  }
) {
  let metadataFetched = false;
  let captionPolicyNotice: string | undefined;
  let title = input.title?.trim() || "Untitled Lecture";
  let youtubeVideoId: string | null = null;
  let canonicalUrl: string | null = null;
  let channelName: string | null = null;
  let thumbnailUrl: string | null = null;
  let durationSeconds: number | null = null;

  if (input.youtubeUrl) {
    const meta = await fetchYouTubeMetadata(input.youtubeUrl);
    metadataFetched = true;
    captionPolicyNotice = meta.captionNote;
    youtubeVideoId = meta.videoId;
    canonicalUrl = meta.canonicalUrl;
    channelName = meta.channelName;
    thumbnailUrl = meta.thumbnailUrl;
    durationSeconds = meta.durationSeconds;
    if (!input.title?.trim()) {
      title = meta.title;
    }
  }

  const initialStatus = input.sourceKind === "youtube" ? "needs_transcript" : "draft";

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("lectures")
    .insert({
      user_id: userId,
      title,
      source_kind: input.sourceKind,
      youtube_video_id: youtubeVideoId,
      youtube_url: canonicalUrl,
      channel_name: channelName,
      thumbnail_url: thumbnailUrl,
      duration_seconds: durationSeconds,
      status: initialStatus,
    })
    .select()
    .single();

  if (error || !data) {
    throw new Error("Unable to create lecture record.");
  }

  return {
    lecture: data as Lecture,
    metadataFetched,
    captionPolicyNotice,
  };
}

export async function renameLecture(
  userId: string,
  lectureId: string,
  title: string
): Promise<Lecture | null> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("lectures")
    .update({ title })
    .eq("id", lectureId)
    .eq("user_id", userId)
    .select()
    .maybeSingle();

  if (error || !data) return null;
  return data as Lecture;
}

export async function uploadLectureSourceFile(userId: string, lectureId: string, file: File) {
  const supabase = await createClient();
  const { data: existing } = await supabase
    .from("lectures")
    .select("id")
    .eq("id", lectureId)
    .eq("user_id", userId)
    .maybeSingle();

  if (!existing) return null;

  const sourceType = detectTranscriptType(file.name);
  if (!sourceType) {
    throw new Error("Only .txt, .srt, and .vtt transcript files are supported.");
  }

  const rawText = await file.text();
  const { byteSize, contentHash } = validateTranscriptContent({
    sourceType,
    rawText,
    mimeType: file.type,
  });

  await supabase
    .from("lectures")
    .update({ status: "uploading", error_message: null })
    .eq("id", lectureId)
    .eq("user_id", userId);

  const safeName = sanitizeFilename(file.name);
  const storagePath = `${userId}/${lectureId}/${Date.now()}-${safeName}`;
  let storedPath: string | null = null;

  try {
    const { error: uploadErr } = await supabase.storage
      .from(STORAGE_BUCKET)
      .upload(storagePath, new Blob([rawText], { type: file.type || "text/plain" }), {
        contentType: file.type || "text/plain",
        upsert: false,
      });

    if (!uploadErr) {
      storedPath = storagePath;
    }
  } catch {
    // Allow local/dev fallback when bucket has not been provisioned yet
    storedPath = null;
  }

  const { data: sourceRow, error: sourceErr } = await supabase
    .from("lecture_sources")
    .insert({
      lecture_id: lectureId,
      user_id: userId,
      source_type: sourceType,
      original_filename: safeName,
      mime_type: file.type || "text/plain",
      storage_path: storedPath,
      content_hash: contentHash,
      byte_size: byteSize,
      has_timestamps: sourceType === "srt" || sourceType === "vtt",
    })
    .select()
    .single();

  if (sourceErr || !sourceRow) {
    throw new Error("Unable to record uploaded lecture source.");
  }

  return {
    sourceId: sourceRow.id as string,
    sourceType,
    originalFilename: safeName,
    storagePath: storedPath,
    contentHash,
    rawText,
  };
}

export async function ingestTranscriptForLecture(
  userId: string,
  lectureId: string,
  input: {
    sourceType: TranscriptSourceType;
    rawText: string;
    originalFilename?: string | null;
    mimeType?: string;
    storagePath?: string | null;
  }
) {
  const supabase = await createClient();
  const { data: existing } = await supabase
    .from("lectures")
    .select("id")
    .eq("id", lectureId)
    .eq("user_id", userId)
    .maybeSingle();

  if (!existing) {
    return null;
  }

  await supabase
    .from("lectures")
    .update({ status: "processing", error_message: null })
    .eq("id", lectureId)
    .eq("user_id", userId);

  try {
    const normalized = parseAndNormalizeTranscript({
      sourceType: input.sourceType,
      rawText: input.rawText,
      mimeType: input.mimeType,
    });

    await supabase
      .from("transcript_segments")
      .delete()
      .eq("lecture_id", lectureId)
      .eq("user_id", userId);

    const { error: sourceErr } = await supabase.from("lecture_sources").insert({
      lecture_id: lectureId,
      user_id: userId,
      source_type: input.sourceType,
      original_filename: input.originalFilename ?? null,
      mime_type: input.mimeType ?? "text/plain",
      storage_path: input.storagePath ?? null,
      content_hash: normalized.contentHash,
      byte_size: normalized.byteSize,
      has_timestamps: normalized.hasTimestamps,
    });

    if (sourceErr) {
      throw new Error("Unable to save lecture source metadata.");
    }

    const rows = normalized.segments.map((seg) => ({
      lecture_id: lectureId,
      user_id: userId,
      segment_index: seg.segmentIndex,
      start_seconds: seg.startSeconds,
      end_seconds: seg.endSeconds,
      speaker: seg.speaker,
      content: seg.content,
    }));

    const { error: segErr } = await supabase.from("transcript_segments").insert(rows);
    if (segErr) {
      throw new Error("Unable to store normalized transcript segments.");
    }

    await supabase
      .from("lectures")
      .update({ status: "completed", error_message: null })
      .eq("id", lectureId)
      .eq("user_id", userId);

    return {
      lectureId,
      status: "completed" as const,
      segmentCount: normalized.segments.length,
      hasTimestamps: normalized.hasTimestamps,
      contentHash: normalized.contentHash,
    };
  } catch (err) {
    const msg = err instanceof Error ? err.message : "Failed to process transcript.";
    await supabase
      .from("lectures")
      .update({ status: "failed", error_message: msg })
      .eq("id", lectureId)
      .eq("user_id", userId);
    throw err;
  }
}

export async function deleteLecture(userId: string, lectureId: string): Promise<boolean> {
  const supabase = await createClient();

  const { data: sources } = await supabase
    .from("lecture_sources")
    .select("storage_path")
    .eq("lecture_id", lectureId)
    .eq("user_id", userId);

  const paths = (sources ?? [])
    .map((s) => s.storage_path as string | null)
    .filter((p): p is string => Boolean(p));

  if (paths.length > 0) {
    await supabase.storage
      .from(STORAGE_BUCKET)
      .remove(paths)
      .catch(() => null);
  }

  const { error, count } = await supabase
    .from("lectures")
    .delete({ count: "exact" })
    .eq("id", lectureId)
    .eq("user_id", userId);

  return !error && (count ?? 0) > 0;
}
