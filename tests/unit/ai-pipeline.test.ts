// @vitest-environment node
import { describe, expect, it } from "vitest";
import { buildPersonalizationBlock } from "@/lib/ai/prompts/explanation.prompt";
import { TopicExtractionOutputSchema } from "@/lib/ai/schemas/learning-content.schema";
import { StructuredNotesOutputSchema } from "@/lib/ai/schemas/notes.schema";
import { ShortSummaryOutputSchema } from "@/lib/ai/schemas/summary.schema";
import {
  verifyExtractedTopics,
  verifySourceReferences,
} from "@/services/ai/generation-validation.service";
import {
  chunkSegmentsForPrompt,
  type ContextSegment,
} from "@/services/ai/transcript-context.service";

const SAMPLE_SEGMENTS: ContextSegment[] = [
  {
    segmentIndex: 0,
    startSeconds: 10,
    endSeconds: 20,
    speaker: "Prof",
    content: "Binary search requires a sorted array and halves the search interval.",
  },
  {
    segmentIndex: 1,
    startSeconds: 22,
    endSeconds: 35,
    speaker: "Prof",
    content: "Boundary conditions like mid calculation prevent integer overflow.",
  },
  {
    segmentIndex: 2,
    startSeconds: 40,
    endSeconds: 55,
    speaker: "Prof",
    content: "Time complexity is O(log n) in the worst case.",
  },
];

describe("AI Transcript Chunking", () => {
  it("preserves segment order, timestamps, and creates overlapping chunks for large transcripts", () => {
    const chunks = chunkSegmentsForPrompt(SAMPLE_SEGMENTS, 95, 1);
    expect(chunks.length).toBeGreaterThan(1);
    expect(chunks[0]).toContain("[seg:0][00:10]");
    expect(chunks[chunks.length - 1]).toContain("[seg:2][00:40]");
  });
});

describe("Source Grounding Verification", () => {
  const segmentMap = new Map(SAMPLE_SEGMENTS.map((s) => [s.segmentIndex, s]));

  it("drops hallucinated segment indices and snaps timestamps to real segment times", () => {
    const verified = verifySourceReferences(
      [
        { segmentIndex: 0, timestampSeconds: 9999, quoteSnippet: "sorted array" },
        { segmentIndex: 999, timestampSeconds: 100, quoteSnippet: "invented segment" },
      ],
      segmentMap
    );

    expect(verified).toHaveLength(1);
    expect(verified[0]?.segmentIndex).toBe(0);
    expect(verified[0]?.timestampSeconds).toBe(10);
  });

  it("computes verified topic timestamp ranges from real segments", () => {
    const verified = verifyExtractedTopics(
      {
        topics: [
          {
            title: "Binary Search",
            description: "Sorted interval halving",
            subtopics: ["Boundary conditions"],
            sourceSegmentIndices: [0, 1, 404],
            startSeconds: 999,
            endSeconds: 999,
            importanceLevel: "high",
            importanceEvidence: "Core lecture focus across segments 0-1",
          },
        ],
      },
      segmentMap
    );

    expect(verified.topics[0]?.sourceSegmentIndices).toEqual([0, 1]);
    expect(verified.topics[0]?.startSeconds).toBe(10);
    expect(verified.topics[0]?.endSeconds).toBe(35);
  });
});

describe("Geniffy Personalization Prompt Builder", () => {
  it("injects explicit style, language, and weak-topic emphasis when available", () => {
    const block = buildPersonalizationBlock({
      learner_preferences: {
        explanation_style: "step_by_step",
        difficulty_level: "beginner",
        session_minutes: 30,
        programming_language: "Python",
      },
      learning_goals: ["Pass algorithms exam"],
      relevant_weaknesses: [
        { topic: "Binary Search", area: "boundary conditions", evidence: "Quiz" },
      ],
      recommended_approach: [],
      briefing_summary: "Prefers step-by-step Python examples.",
      memory_available: true,
    });

    expect(block).toContain("step by step");
    expect(block).toContain("Python");
    expect(block).toContain("boundary conditions");
  });

  it("degrades cleanly when Geniffy context is null", () => {
    const block = buildPersonalizationBlock(null);
    expect(block).toContain("intermediate depth");
  });
});

describe("Structured AI Output Schemas", () => {
  it("rejects incomplete summary, notes, and topic schemas", () => {
    expect(ShortSummaryOutputSchema.safeParse({ mainTopic: "Only title" }).success).toBe(false);
    expect(StructuredNotesOutputSchema.safeParse({ title: "No topics" }).success).toBe(false);
    expect(TopicExtractionOutputSchema.safeParse({ topics: [] }).success).toBe(false);
  });
});
