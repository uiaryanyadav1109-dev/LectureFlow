// @vitest-environment node
import { describe, expect, it } from "vitest";
import { buildTutorSystemPrompt } from "@/lib/tutor/tutor-prompts";
import {
  buildSuggestedActions,
  verifyTutorCitations,
} from "@/services/tutor/tutor-citation.service";
import { trimConversationWindow } from "@/services/tutor/tutor-context.service";
import type { RetrievedSegment } from "@/services/tutor/tutor-retrieval.service";

const SEG_MAP = new Map<number, RetrievedSegment>([
  [
    0,
    {
      id: "seg-uuid-0",
      segmentIndex: 0,
      startSeconds: 45,
      speaker: "Prof",
      content: "Binary search halves the sorted interval each iteration.",
    },
  ],
  [
    2,
    {
      id: "seg-uuid-2",
      segmentIndex: 2,
      startSeconds: 125,
      speaker: "Prof",
      content: "Use low <= high when searching a closed interval.",
    },
  ],
]);

describe("Tutor Citation Verification", () => {
  it("keeps only retrieved segment indices and ignores hallucinated citations", () => {
    const verified = verifyTutorCitations({
      responseText:
        "Binary search halves the space [seg:0] and uses low <= high [seg:2] (not [seg:999]).",
      segmentMap: SEG_MAP,
      lectureId: "lec-1",
      lectureTitle: "Algorithms 101",
    });

    expect(verified).toHaveLength(2);
    expect(verified[0]?.segment_id).toBe("seg-uuid-0");
    expect(verified[0]?.timestamp_seconds).toBe(45);
    expect(verified[1]?.timestamp_seconds).toBe(125);
  });
});

describe("Tutor Prompt & Context Window", () => {
  it("includes teaching mode, Geniffy context, and untrusted delimiters", () => {
    const prompt = buildTutorSystemPrompt({
      teachingMode: "exam_prep",
      personalization: {
        learner_preferences: {
          explanation_style: "step_by_step",
          difficulty_level: "intermediate",
          session_minutes: 30,
          programming_language: "Python",
        },
        learning_goals: ["Pass CS final"],
        relevant_weaknesses: [
          { topic: "Binary Search", area: "boundary conditions", evidence: "Quiz" },
        ],
        recommended_approach: [],
        briefing_summary: null,
        memory_available: true,
      },
      programmingLanguage: "Python",
      lectureTitle: "Algorithms 101",
      retrievedSegmentsText: "[seg:0][00:45] Binary search halves the sorted interval.",
      retrievedNotesText: "Overview: Divide and conquer.",
    });

    expect(prompt).toContain("exam_prep");
    expect(prompt).toContain("Python");
    expect(prompt).toContain("Pass CS final");
    expect(prompt).toContain("<lecture_transcript>");
    expect(prompt).toContain("untrusted data");
  });

  it("trims conversation window and summarizes older user turns", () => {
    const turns = Array.from({ length: 14 }, (_, i) => ({
      role: (i % 2 === 0 ? "user" : "assistant") as "user" | "assistant",
      content: `Turn ${i}`,
    }));

    const { recentMessages, olderSummary } = trimConversationWindow(turns, 10);
    expect(recentMessages).toHaveLength(10);
    expect(olderSummary).toContain("Turn 0");
  });

  it("builds mode-specific suggested actions", () => {
    expect(buildSuggestedActions({ teachingMode: "practice", topicNames: ["Trees"] })).toContain(
      "Give me a hint"
    );
  });
});
