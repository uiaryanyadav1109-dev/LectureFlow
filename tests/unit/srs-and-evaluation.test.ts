// @vitest-environment node
import { describe, expect, it } from "vitest";
import { calculateNextReview } from "@/lib/srs/sm2";
import { formatDeckAsCsv } from "@/services/learning/flashcards.service";
import { formatNotesAsMarkdown } from "@/services/learning/notes.service";
import { evaluateObjectiveQuestion } from "@/services/learning/quizzes.service";

describe("SM-2 Spaced Repetition Scheduler", () => {
  const fixedNow = new Date("2026-12-18T10:00:00.000Z");

  it("handles 'again', 'hard', 'good', and 'easy' deterministically", () => {
    const again = calculateNextReview({
      rating: "again",
      reviewCount: 3,
      intervalDays: 10,
      easeFactor: 2.5,
      now: fixedNow,
    });
    expect(again.intervalDays).toBe(0);
    expect(again.reviewCount).toBe(0);
    expect(again.masteryStatus).toBe("review");
    expect(again.nextReviewAt).toBe("2026-12-18T10:10:00.000Z");

    const good1 = calculateNextReview({
      rating: "good",
      reviewCount: 0,
      intervalDays: 0,
      easeFactor: 2.5,
      now: fixedNow,
    });
    expect(good1.intervalDays).toBe(1);

    const good2 = calculateNextReview({
      rating: "good",
      reviewCount: 1,
      intervalDays: 1,
      easeFactor: 2.5,
      now: fixedNow,
    });
    expect(good2.intervalDays).toBe(6);
    expect(good2.masteryStatus).toBe("known");

    const easy = calculateNextReview({
      rating: "easy",
      reviewCount: 0,
      intervalDays: 0,
      easeFactor: 2.5,
      now: fixedNow,
    });
    expect(easy.intervalDays).toBe(4);
    expect(easy.easeFactor).toBe(2.65);
  });
});

describe("Objective Quiz Evaluation", () => {
  it("grades mcq, true_false, and multi_select accurately", () => {
    expect(
      evaluateObjectiveQuestion(
        {
          question_type: "mcq",
          correct_answer: "O(log n)",
          correct_answers: null,
          marks: 2,
        },
        "O(log n)"
      )
    ).toEqual({ isCorrect: true, earnedMarks: 2 });

    expect(
      evaluateObjectiveQuestion(
        {
          question_type: "true_false",
          correct_answer: "True",
          correct_answers: null,
          marks: 1,
        },
        "False"
      )
    ).toEqual({ isCorrect: false, earnedMarks: 0 });

    expect(
      evaluateObjectiveQuestion(
        {
          question_type: "multi_select",
          correct_answer: "A, B",
          correct_answers: ["Option A", "Option B"],
          marks: 3,
        },
        ["Option B", "Option A"]
      )
    ).toEqual({ isCorrect: true, earnedMarks: 3 });
  });
});

describe("Export Formatters", () => {
  it("exports notes to Markdown and flashcards to escaped CSV", () => {
    const md = formatNotesAsMarkdown({
      title: "Binary Search",
      detailed_summary: "Halves sorted arrays.",
      personal_notes: "Check mid = low + (high - low) / 2",
      short_summary: ["O(log n) time"],
      topics: [],
    });
    expect(md).toContain("# Binary Search");
    expect(md).toContain("## Personal Notes");

    const csv = formatDeckAsCsv([
      {
        front: 'What is "mid"?',
        back: "Middle index",
        topic_tag: "Binary Search",
        difficulty: "easy",
      },
    ]);
    expect(csv).toContain('"What is ""mid""?"');
  });
});
