import "server-only";
import type { NotesTopicItem } from "@/components/learning/NotesViewer";
import { createClient } from "@/lib/supabase/server";
import { formatTimestamp } from "@/lib/transcripts/timestamps";
import { MAX_RETRIEVED_SEGMENTS } from "@/lib/tutor/tutor-config";

export interface RetrievedSegment {
  id: string;
  segmentIndex: number;
  startSeconds: number | null;
  speaker: string | null;
  content: string;
}

export interface TutorRetrievalResult {
  lectureId: string | null;
  lectureTitle: string | null;
  segments: RetrievedSegment[];
  segmentMap: Map<number, RetrievedSegment>;
  formattedSegments: string;
  formattedNotes: string;
  topicNames: string[];
}

export async function retrieveTutorContext(params: {
  userId: string;
  lectureId: string | null;
  query: string;
  topicFilter?: string;
}): Promise<TutorRetrievalResult> {
  if (!params.lectureId) {
    return {
      lectureId: null,
      lectureTitle: null,
      segments: [],
      segmentMap: new Map(),
      formattedSegments: "",
      formattedNotes: "",
      topicNames: [],
    };
  }

  const supabase = await createClient();
  const { data: lecture } = await supabase
    .from("lectures")
    .select("id, title")
    .eq("id", params.lectureId)
    .eq("user_id", params.userId)
    .maybeSingle();

  if (!lecture) {
    throw new Error("Lecture not found or not owned by user.");
  }

  const searchQuery = [params.query, params.topicFilter].filter(Boolean).join(" ").trim();
  const seenIds = new Set<string>();
  const collected: RetrievedSegment[] = [];

  // 1. PostgreSQL Full-Text Search on transcript_segments
  if (searchQuery) {
    const { data: ftsRows } = await supabase
      .from("transcript_segments")
      .select("id, segment_index, start_seconds, speaker, content")
      .eq("lecture_id", lecture.id)
      .eq("user_id", params.userId)
      .textSearch("content", searchQuery, { type: "websearch", config: "english" })
      .limit(MAX_RETRIEVED_SEGMENTS);

    for (const row of ftsRows ?? []) {
      const id = String(row.id);
      if (!seenIds.has(id)) {
        seenIds.add(id);
        collected.push({
          id,
          segmentIndex: Number(row.segment_index),
          startSeconds: row.start_seconds !== null ? Number(row.start_seconds) : null,
          speaker: row.speaker ? String(row.speaker) : null,
          content: String(row.content),
        });
      }
    }
  }

  // 2. Fallback to initial ordered segments if FTS returned fewer than 3 matches
  if (collected.length < 3) {
    const { data: fallbackRows } = await supabase
      .from("transcript_segments")
      .select("id, segment_index, start_seconds, speaker, content")
      .eq("lecture_id", lecture.id)
      .eq("user_id", params.userId)
      .order("segment_index", { ascending: true })
      .limit(MAX_RETRIEVED_SEGMENTS);

    for (const row of fallbackRows ?? []) {
      if (collected.length >= MAX_RETRIEVED_SEGMENTS) break;
      const id = String(row.id);
      if (!seenIds.has(id)) {
        seenIds.add(id);
        collected.push({
          id,
          segmentIndex: Number(row.segment_index),
          startSeconds: row.start_seconds !== null ? Number(row.start_seconds) : null,
          speaker: row.speaker ? String(row.speaker) : null,
          content: String(row.content),
        });
      }
    }
  }

  collected.sort((a, b) => a.segmentIndex - b.segmentIndex);

  const segmentMap = new Map<number, RetrievedSegment>();
  const formattedSegments = collected
    .map((s) => {
      segmentMap.set(s.segmentIndex, s);
      const ts = formatTimestamp(s.startSeconds);
      const tsTag = ts ? `[${ts}]` : "";
      const spk = s.speaker ? `${s.speaker}: ` : "";
      return `[seg:${s.segmentIndex}]${tsTag} ${spk}${s.content}`;
    })
    .join("\n");

  // 3. Load structured notes for additional lecture context
  const { data: notesRow } = await supabase
    .from("learning_notes")
    .select("detailed_summary, topics")
    .eq("lecture_id", lecture.id)
    .eq("user_id", params.userId)
    .maybeSingle();

  let formattedNotes = "";
  const topicNames: string[] = [];

  if (notesRow) {
    const topics = (notesRow.topics as NotesTopicItem[]) ?? [];
    topics.forEach((t) => topicNames.push(t.title));

    const qLower = searchQuery.toLowerCase();
    const relevantTopics = topics
      .filter(
        (t) =>
          !qLower ||
          t.title.toLowerCase().includes(qLower) ||
          t.explanation.toLowerCase().includes(qLower)
      )
      .slice(0, 3);

    const chosenTopics = relevantTopics.length > 0 ? relevantTopics : topics.slice(0, 2);
    formattedNotes = [
      `Overview: ${String(notesRow.detailed_summary ?? "")}`,
      ...chosenTopics.map((t) => `Topic "${t.title}": ${t.explanation.slice(0, 400)}`),
    ].join("\n");
  }

  return {
    lectureId: lecture.id as string,
    lectureTitle: String(lecture.title),
    segments: collected,
    segmentMap,
    formattedSegments,
    formattedNotes,
    topicNames,
  };
}
