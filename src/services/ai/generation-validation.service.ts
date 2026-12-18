import "server-only";
import type { TopicExtractionOutput } from "@/lib/ai/schemas/learning-content.schema";
import type { StructuredNotesOutput } from "@/lib/ai/schemas/notes.schema";
import type {
  DetailedSummaryOutput,
  ShortSummaryOutput,
  SourceReference,
} from "@/lib/ai/schemas/summary.schema";
import type { ContextSegment } from "@/services/ai/transcript-context.service";

export function verifySourceReferences(
  refs: SourceReference[],
  segmentMap: Map<number, ContextSegment>
): SourceReference[] {
  const seen = new Set<number>();
  const verified: SourceReference[] = [];

  for (const ref of refs) {
    const seg = segmentMap.get(ref.segmentIndex);
    if (!seg || seen.has(ref.segmentIndex)) continue;
    seen.add(ref.segmentIndex);
    verified.push({
      segmentIndex: ref.segmentIndex,
      // Always snap timestamp to the real segment's startSeconds
      timestampSeconds: seg.startSeconds,
      quoteSnippet: ref.quoteSnippet.slice(0, 200),
    });
  }

  return verified;
}

export function verifyShortSummarySources(
  summary: ShortSummaryOutput,
  segmentMap: Map<number, ContextSegment>
): ShortSummaryOutput {
  return {
    ...summary,
    sourceReferences: verifySourceReferences(summary.sourceReferences, segmentMap),
  };
}

export function verifyDetailedSummarySources(
  summary: DetailedSummaryOutput,
  segmentMap: Map<number, ContextSegment>
): DetailedSummaryOutput {
  return {
    ...summary,
    sections: summary.sections.map((sec) => ({
      ...sec,
      sourceReferences: verifySourceReferences(sec.sourceReferences, segmentMap),
    })),
  };
}

export function verifyNotesSources(
  notes: StructuredNotesOutput,
  segmentMap: Map<number, ContextSegment>
): StructuredNotesOutput {
  return {
    ...notes,
    topics: notes.topics.map((topic) => ({
      ...topic,
      sourceReferences: verifySourceReferences(topic.sourceReferences, segmentMap),
    })),
  };
}

export function verifyExtractedTopics(
  extracted: TopicExtractionOutput,
  segmentMap: Map<number, ContextSegment>
): TopicExtractionOutput {
  return {
    topics: extracted.topics.map((t) => {
      const validIndices = t.sourceSegmentIndices.filter((idx) => segmentMap.has(idx));
      const matchedSegments = validIndices
        .map((idx) => segmentMap.get(idx)!)
        .filter((s) => s.startSeconds !== null);

      const startSeconds =
        matchedSegments.length > 0
          ? Math.min(...matchedSegments.map((s) => s.startSeconds!))
          : null;
      const endSeconds =
        matchedSegments.length > 0
          ? Math.max(...matchedSegments.map((s) => s.endSeconds ?? s.startSeconds!))
          : null;

      return {
        ...t,
        sourceSegmentIndices: validIndices,
        startSeconds,
        endSeconds,
      };
    }),
  };
}
