import "server-only";
import {
  CHUNK_MAX_CHARS,
  CHUNK_OVERLAP_SEGMENTS,
  MAX_SINGLE_PASS_CHARS,
  MAX_TRANSCRIPT_SEGMENTS_PER_JOB,
} from "@/lib/ai/config";
import { createClient } from "@/lib/supabase/server";
import { formatTimestamp } from "@/lib/transcripts/timestamps";
import type { Lecture } from "@/types/database";

export interface ContextSegment {
  segmentIndex: number;
  startSeconds: number | null;
  endSeconds: number | null;
  speaker: string | null;
  content: string;
}

export interface PreparedTranscriptContext {
  lecture: Lecture;
  segments: ContextSegment[];
  segmentMap: Map<number, ContextSegment>;
  formattedText: string;
  chunks: string[];
  isLargeTranscript: boolean;
}

export function formatSegmentsForPrompt(segments: ContextSegment[]): string {
  return segments
    .map((seg) => {
      const ts = formatTimestamp(seg.startSeconds);
      const tsTag = ts ? `[${ts}]` : "";
      const speakerTag = seg.speaker ? `${seg.speaker}: ` : "";
      return `[seg:${seg.segmentIndex}]${tsTag} ${speakerTag}${seg.content}`;
    })
    .join("\n");
}

export function chunkSegmentsForPrompt(
  segments: ContextSegment[],
  maxChunkChars = CHUNK_MAX_CHARS,
  overlap = CHUNK_OVERLAP_SEGMENTS
): string[] {
  const chunks: string[] = [];
  let i = 0;

  while (i < segments.length) {
    const batch: ContextSegment[] = [];
    let charCount = 0;

    while (i < segments.length) {
      const lineLen = segments[i].content.length + 24;
      if (batch.length > 0 && charCount + lineLen > maxChunkChars) {
        break;
      }
      batch.push(segments[i]);
      charCount += lineLen;
      i++;
    }

    chunks.push(formatSegmentsForPrompt(batch));
    if (i < segments.length && overlap > 0) {
      i = Math.max(i - overlap, i - batch.length + 1);
    }
  }

  return chunks;
}

export async function loadLectureTranscriptContext(
  userId: string,
  lectureId: string
): Promise<PreparedTranscriptContext | null> {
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

  const { data: rawSegments, error: segErr } = await supabase
    .from("transcript_segments")
    .select("segment_index, start_seconds, end_seconds, speaker, content")
    .eq("lecture_id", lectureId)
    .eq("user_id", userId)
    .order("segment_index", { ascending: true })
    .limit(MAX_TRANSCRIPT_SEGMENTS_PER_JOB);

  if (segErr) {
    throw new Error("Unable to load lecture transcript segments.");
  }

  const segments: ContextSegment[] = (rawSegments ?? [])
    .map((row) => ({
      segmentIndex: Number(row.segment_index),
      startSeconds: row.start_seconds !== null ? Number(row.start_seconds) : null,
      endSeconds: row.end_seconds !== null ? Number(row.end_seconds) : null,
      speaker: row.speaker ? String(row.speaker) : null,
      content: String(row.content ?? "").trim(),
    }))
    .filter((s) => s.content.length > 0);

  if (segments.length === 0) {
    throw new Error("This lecture has no transcript segments yet. Import a transcript first.");
  }

  const segmentMap = new Map<number, ContextSegment>();
  for (const seg of segments) {
    segmentMap.set(seg.segmentIndex, seg);
  }

  const formattedText = formatSegmentsForPrompt(segments);
  const isLargeTranscript = formattedText.length > MAX_SINGLE_PASS_CHARS;
  const chunks = isLargeTranscript ? chunkSegmentsForPrompt(segments) : [formattedText];

  return {
    lecture: lecture as Lecture,
    segments,
    segmentMap,
    formattedText,
    chunks,
    isLargeTranscript,
  };
}
