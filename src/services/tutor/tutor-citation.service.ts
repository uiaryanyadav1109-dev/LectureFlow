import "server-only";
import type { TeachingMode } from "@/lib/tutor/tutor-config";
import type { VerifiedTutorSource } from "@/lib/tutor/tutor-schemas";
import type { RetrievedSegment } from "@/services/tutor/tutor-retrieval.service";

export function verifyTutorCitations(params: {
  responseText: string;
  segmentMap: Map<number, RetrievedSegment>;
  lectureId: string | null;
  lectureTitle: string | null;
}): VerifiedTutorSource[] {
  if (!params.lectureId || params.segmentMap.size === 0) {
    return [];
  }

  const regex = /\[seg:(\d+)\]/g;
  const seen = new Set<number>();
  const verified: VerifiedTutorSource[] = [];

  let match: RegExpExecArray | null;
  while ((match = regex.exec(params.responseText)) !== null) {
    const segIdx = Number(match[1]);
    if (seen.has(segIdx)) continue;
    const seg = params.segmentMap.get(segIdx);
    if (!seg) continue;

    seen.add(segIdx);
    verified.push({
      lecture_id: params.lectureId,
      lecture_title: params.lectureTitle ?? "Lecture",
      segment_id: seg.id,
      segment_index: seg.segmentIndex,
      timestamp_seconds: seg.startSeconds,
      excerpt: seg.content.slice(0, 160),
    });
  }

  return verified;
}

export function buildSuggestedActions(params: {
  teachingMode: TeachingMode;
  topicNames: string[];
}): string[] {
  const firstTopic = params.topicNames[0];
  if (params.teachingMode === "practice") {
    return ["Give me a hint", "Show a step-by-step solution", "Next practice question"];
  }
  if (params.teachingMode === "exam_prep") {
    return [
      "Give an exam-style question",
      "List key definitions & formulas",
      "Common mistakes to avoid",
    ];
  }
  return [
    "Explain another way",
    "Give a concrete example",
    firstTopic ? `Test my understanding of ${firstTopic}` : "Test my understanding",
  ];
}
