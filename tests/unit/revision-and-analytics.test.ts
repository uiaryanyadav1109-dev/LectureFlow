import { describe, expect, it } from "vitest";
import {
  calculateStudyStreaks,
  evaluateTopicPerformance,
  isWithinDateRange,
  toLocalDateKey,
} from "@/lib/analytics/metrics";
import { prioritizeTopics } from "@/lib/revision/prioritizer";
import { generateDeterministicSchedule } from "@/lib/revision/scheduler";

describe("prioritizeTopics", () => {
  it("ranks verified weak topics with overdue flashcards as high priority with rationale", () => {
    const result = prioritizeTopics([
      {
        topic: "Dynamic Programming",
        userImportance: "medium",
        quizAccuracyPercent: 45,
        quizAttemptsCount: 3,
        againOrHardFlashcardCount: 4,
        overdueFlashcardCount: 3,
        daysSinceLastStudied: 10,
        daysUntilExam: 5,
      },
      {
        topic: "Arrays",
        userImportance: "low",
        quizAccuracyPercent: 92,
        quizAttemptsCount: 4,
        againOrHardFlashcardCount: 0,
        overdueFlashcardCount: 0,
        daysSinceLastStudied: 1,
        daysUntilExam: 5,
      },
    ]);

    expect(result[0].topic).toBe("Dynamic Programming");
    expect(result[0].priority).toBe("high");
    expect(result[0].evidenceCategory).toBe("verified_weak");
    expect(result[0].reason).toContain("45%");
    expect(result[1].topic).toBe("Arrays");
  });

  it("marks no-evidence topics with high user importance as user_priority rather than weak", () => {
    const result = prioritizeTopics([
      {
        topic: "Graph Theory",
        userImportance: "high",
        quizAccuracyPercent: null,
        quizAttemptsCount: 0,
        againOrHardFlashcardCount: 0,
        overdueFlashcardCount: 0,
        daysSinceLastStudied: null,
        daysUntilExam: null,
      },
    ]);

    expect(result[0].evidenceCategory).toBe("user_priority");
    expect(result[0].priority).toBe("medium");
  });
});

describe("generateDeterministicSchedule", () => {
  it("respects daily capacity, preferred study days, and non-overlapping slots", () => {
    const topics = prioritizeTopics([
      {
        topic: "Binary Search",
        userImportance: "high",
        quizAccuracyPercent: 50,
        quizAttemptsCount: 2,
        againOrHardFlashcardCount: 2,
        overdueFlashcardCount: 1,
        daysSinceLastStudied: 6,
        daysUntilExam: 10,
      },
      {
        topic: "Sorting",
        userImportance: "medium",
        quizAccuracyPercent: 70,
        quizAttemptsCount: 2,
        againOrHardFlashcardCount: 0,
        overdueFlashcardCount: 0,
        daysSinceLastStudied: 3,
        daysUntilExam: 10,
      },
    ]);

    // 2026-04-06 is Monday (1). Allow only Monday (1) and Wednesday (3).
    const schedule = generateDeterministicSchedule({
      goalId: "goal-1",
      subjectName: "Algorithms",
      prioritizedTopics: topics,
      startDateIso: "2026-04-06",
      daysToSchedule: 5,
      dailyStudyMinutes: 60,
      sessionMinutes: 30,
      breakMinutes: 5,
      preferredDays: [1, 3],
      preferredMethods: ["review_notes", "review_flashcards", "attempt_quiz"],
    });

    expect(schedule.length).toBeGreaterThan(0);

    // Verify all tasks land on Monday (2026-04-06) or Wednesday (2026-04-08)
    for (const item of schedule) {
      expect(["2026-04-06", "2026-04-08"]).toContain(item.scheduledDate);
    }

    // Verify daily capacity is never exceeded
    const minutesByDay = new Map<string, number>();
    for (const item of schedule) {
      minutesByDay.set(
        item.scheduledDate,
        (minutesByDay.get(item.scheduledDate) ?? 0) + item.recommendedMinutes
      );
    }
    for (const total of minutesByDay.values()) {
      expect(total).toBeLessThanOrEqual(60);
    }

    // Verify non-overlapping start times on the same day
    const mondayTasks = schedule.filter((t) => t.scheduledDate === "2026-04-06");
    if (mondayTasks.length >= 2) {
      expect(mondayTasks[0].startTime).toBe("09:00");
      expect(mondayTasks[1].startTime).toBe("09:35"); // 30m session + 5m break
    }
  });
});

describe("Analytics metrics & streaks", () => {
  it("calculates timezone-aware streaks and deduplicates same-day activity", () => {
    const now = new Date("2026-04-10T12:00:00Z");
    const timestamps = [
      "2026-04-10T09:00:00Z",
      "2026-04-10T11:00:00Z", // duplicate day
      "2026-04-09T15:00:00Z",
      "2026-04-08T10:00:00Z",
      // Gap on 2026-04-07
      "2026-04-06T10:00:00Z",
      "2026-04-05T10:00:00Z",
      "2026-04-04T10:00:00Z",
      "2026-04-03T10:00:00Z",
    ];

    const streaks = calculateStudyStreaks(timestamps, "UTC", now);
    expect(streaks.currentStreak).toBe(3);
    expect(streaks.longestStreak).toBe(4);
    expect(toLocalDateKey("2026-04-10T22:00:00Z", "Asia/Kolkata")).toBe("2026-04-11");
  });

  it("never claims strong performance from a single quiz attempt", () => {
    const singleAttempt = evaluateTopicPerformance({
      quizPercentages: [100],
      flashcardReviewsCount: 0,
      againHardCount: 0,
    });
    expect(singleAttempt.state).toBe("insufficient_data");

    const strong = evaluateTopicPerformance({
      quizPercentages: [85, 90],
      flashcardReviewsCount: 5,
      againHardCount: 0,
    });
    expect(strong.state).toBe("strong_performance");

    const weak = evaluateTopicPerformance({
      quizPercentages: [40, 50],
      flashcardReviewsCount: 4,
      againHardCount: 3,
    });
    expect(weak.state).toBe("needs_practice");
  });

  it("filters timestamps accurately by date range", () => {
    const now = new Date("2026-04-10T12:00:00Z");
    expect(isWithinDateRange("2026-04-08T12:00:00Z", "7d", now)).toBe(true);
    expect(isWithinDateRange("2026-03-20T12:00:00Z", "7d", now)).toBe(false);
    expect(isWithinDateRange("2026-03-20T12:00:00Z", "30d", now)).toBe(true);
    expect(isWithinDateRange("2020-01-01T00:00:00Z", "all", now)).toBe(true);
  });
});
