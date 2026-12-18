import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { spaceIdForUser } from "@/lib/geniffy/config";
import { memoryWriteSchema, personalizedContextSchema } from "@/lib/validation/memory";

const mockBriefing = vi.fn();
const mockSearch = vi.fn();
const mockAdd = vi.fn();

vi.mock("@/lib/geniffy/client", () => ({
  isGeniffyConfigured: () => true,
  getUserMemorySpace: vi.fn(() => ({
    briefing: mockBriefing,
    search: mockSearch,
    memories: { add: mockAdd },
  })),
  mapGeniffyError: (err: unknown) => ({
    code: "GENIFFY_UNAVAILABLE",
    status: 503,
    message: err instanceof Error ? err.message : "Unavailable",
    retryable: true,
  }),
}));

vi.mock("@/lib/supabase/server", () => ({
  createClient: vi.fn(async () => ({
    from: () => ({
      select: () => ({
        eq: () => ({
          maybeSingle: async () => ({
            data: {
              explanation_style: "step_by_step",
              difficulty_level: "intermediate",
              session_minutes: 25,
              learning_goals: ["Master Binary Search"],
            },
          }),
        }),
      }),
      insert: async () => ({ error: null }),
      upsert: async () => ({ error: null }),
    }),
  })),
}));

import { retrievePersonalizedContext } from "@/services/memory/memory-retrieval.service";
import { writeLearnerMemory } from "@/services/memory/memory-write.service";

describe("spaceIdForUser", () => {
  it("formats isolated per-user space IDs and rejects invalid IDs", () => {
    expect(spaceIdForUser("user-123")).toBe("lectureflow_user_user-123");
    expect(() => spaceIdForUser("")).toThrow();
    expect(() => spaceIdForUser("user/../../etc")).toThrow();
  });
});

describe("memoryWriteSchema & writeLearnerMemory", () => {
  afterEach(() => {
    vi.clearAllMocks();
  });

  it("rejects unverified AI assumptions", () => {
    const result = memoryWriteSchema.safeParse({
      category: "topic_progress",
      source: "ai_assumption",
      title: "Guess",
      text: "The learner seems confused about pointers.",
    });
    expect(result.success).toBe(false);
  });

  it("rejects credential-like strings before calling Geniffy", async () => {
    const res = await writeLearnerMemory("user-123", {
      category: "explicit_instruction",
      source: "explicit_user_statement",
      title: "Secret",
      text: "My key is sk-1234567890abcdef1234567890",
    });

    expect(res.saved).toBe(false);
    expect(mockAdd).not.toHaveBeenCalled();
  });

  it("writes verified quiz outcomes with provenance labels", async () => {
    mockAdd.mockResolvedValue({ id: "src_1", status: "learned" });

    const res = await writeLearnerMemory("user-123", {
      category: "topic_progress",
      source: "verified_quiz_attempt",
      sourceId: "attempt-1",
      topic: "Binary Search",
      title: "Binary Search Quiz",
      text: "Scored 4/10 on Binary Search; missed boundary conditions.",
    });

    expect(res.saved).toBe(true);
    expect(res.sourceId).toBe("src_1");
    expect(mockAdd).toHaveBeenCalledWith(
      expect.objectContaining({
        labels: expect.objectContaining({
          user_id: "user-123",
          category: "topic_progress",
          source: "verified_quiz_attempt",
          topic: "Binary Search",
        }),
      })
    );
  });
});

describe("retrievePersonalizedContext", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("excludes irrelevant memories and returns schema-valid context", async () => {
    mockBriefing.mockResolvedValue("Prefers step-by-step explanations.");
    mockSearch.mockResolvedValue([
      {
        id: 1,
        text: "Missed Binary Search boundary conditions (4/10).",
        kind: "detail",
        status: "current",
        source: {
          id: "s1",
          kind: "note",
          title: "Quiz",
          labels: {
            category: "topic_progress",
            source: "verified_quiz_attempt",
            topic: "Binary Search",
          },
        },
      },
      {
        id: 2,
        text: "Studied French Revolution causes.",
        kind: "detail",
        status: "current",
        source: {
          id: "s2",
          kind: "note",
          title: "History",
          labels: {
            category: "topic_progress",
            source: "verified_quiz_attempt",
            topic: "History",
          },
        },
      },
    ]);

    const ctx = await retrievePersonalizedContext({
      userId: "user-123",
      topic: "Binary Search",
      task: "Generate lecture notes",
    });

    expect(personalizedContextSchema.safeParse(ctx).success).toBe(true);
    expect(ctx.memory_available).toBe(true);
    expect(ctx.relevant_weaknesses).toHaveLength(1);
    expect(ctx.relevant_weaknesses[0]?.topic).toBe("Binary Search");
  });

  it("degrades gracefully when Geniffy fails", async () => {
    mockBriefing.mockRejectedValue(new Error("Connection timeout"));
    mockSearch.mockRejectedValue(new Error("Connection timeout"));

    const ctx = await retrievePersonalizedContext({
      userId: "user-123",
      topic: "Binary Search",
      task: "AI Tutor",
    });

    expect(ctx.memory_available).toBe(false);
    expect(ctx.learner_preferences.explanation_style).toBe("step_by_step");
  });
});
