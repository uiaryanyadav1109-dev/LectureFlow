export type DateRangeFilter = "7d" | "30d" | "90d" | "all";

export function isWithinDateRange(
  isoTimestamp: string,
  range: DateRangeFilter,
  now = new Date()
): boolean {
  if (range === "all") return true;
  const days = range === "7d" ? 7 : range === "30d" ? 30 : 90;
  const cutoff = now.getTime() - days * 86_400_000;
  return new Date(isoTimestamp).getTime() >= cutoff;
}

export function toLocalDateKey(isoTimestamp: string, timeZone = "UTC"): string {
  try {
    const parts = new Intl.DateTimeFormat("en-CA", {
      timeZone,
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
    }).formatToParts(new Date(isoTimestamp));
    const y = parts.find((p) => p.type === "year")?.value ?? "1970";
    const m = parts.find((p) => p.type === "month")?.value ?? "01";
    const d = parts.find((p) => p.type === "day")?.value ?? "01";
    return `${y}-${m}-${d}`;
  } catch {
    return new Date(isoTimestamp).toISOString().slice(0, 10);
  }
}

/**
 * Computes current and longest study streaks from verified activity timestamps.
 * A study day requires >= 1 recorded study session, quiz submission, flashcard review, or completed revision task.
 */
export function calculateStudyStreaks(
  activityTimestamps: string[],
  timeZone = "UTC",
  now = new Date()
): { currentStreak: number; longestStreak: number; activeDays: number } {
  if (activityTimestamps.length === 0) {
    return { currentStreak: 0, longestStreak: 0, activeDays: 0 };
  }

  const uniqueDays = [
    ...new Set(activityTimestamps.map((ts) => toLocalDateKey(ts, timeZone))),
  ].sort();
  if (uniqueDays.length === 0) {
    return { currentStreak: 0, longestStreak: 0, activeDays: 0 };
  }

  let longestStreak = 1;
  let running = 1;

  for (let i = 1; i < uniqueDays.length; i++) {
    const prevMs = Date.parse(`${uniqueDays[i - 1]}T00:00:00Z`);
    const currMs = Date.parse(`${uniqueDays[i]}T00:00:00Z`);
    const diffDays = Math.round((currMs - prevMs) / 86_400_000);
    if (diffDays === 1) {
      running++;
      if (running > longestStreak) longestStreak = running;
    } else {
      running = 1;
    }
  }

  const todayKey = toLocalDateKey(now.toISOString(), timeZone);
  const yesterdayKey = toLocalDateKey(new Date(now.getTime() - 86_400_000).toISOString(), timeZone);
  const lastActive = uniqueDays[uniqueDays.length - 1];

  let currentStreak = 0;
  if (lastActive === todayKey || lastActive === yesterdayKey) {
    currentStreak = 1;
    for (let i = uniqueDays.length - 2; i >= 0; i--) {
      const prevMs = Date.parse(`${uniqueDays[i]}T00:00:00Z`);
      const nextMs = Date.parse(`${uniqueDays[i + 1]}T00:00:00Z`);
      if (Math.round((nextMs - prevMs) / 86_400_000) === 1) {
        currentStreak++;
      } else {
        break;
      }
    }
  }

  return { currentStreak, longestStreak, activeDays: uniqueDays.length };
}

export type TopicPerformanceState =
  "strong_performance" | "improving" | "needs_practice" | "insufficient_data";

/**
 * Transparent topic performance evaluation.
 * Never claims mastery from a single correct answer (requires >= 2 quiz/review signals).
 */
export function evaluateTopicPerformance(params: {
  quizPercentages: number[];
  flashcardReviewsCount: number;
  againHardCount: number;
}): { state: TopicPerformanceState; averageQuizPercent: number | null; evidenceCount: number } {
  const evidenceCount = params.quizPercentages.length + params.flashcardReviewsCount;
  const averageQuizPercent =
    params.quizPercentages.length > 0
      ? Math.round(
          params.quizPercentages.reduce((a, b) => a + b, 0) / params.quizPercentages.length
        )
      : null;

  if (evidenceCount < 2) {
    return { state: "insufficient_data", averageQuizPercent, evidenceCount };
  }

  if (averageQuizPercent !== null && averageQuizPercent < 60) {
    return { state: "needs_practice", averageQuizPercent, evidenceCount };
  }

  if (params.againHardCount >= 2 && (averageQuizPercent === null || averageQuizPercent < 80)) {
    return { state: "needs_practice", averageQuizPercent, evidenceCount };
  }

  if (
    params.quizPercentages.length >= 2 &&
    params.quizPercentages[params.quizPercentages.length - 1] > params.quizPercentages[0]
  ) {
    return {
      state:
        averageQuizPercent !== null && averageQuizPercent >= 80
          ? "strong_performance"
          : "improving",
      averageQuizPercent,
      evidenceCount,
    };
  }

  if (
    averageQuizPercent !== null &&
    averageQuizPercent >= 80 &&
    params.quizPercentages.length >= 2
  ) {
    return { state: "strong_performance", averageQuizPercent, evidenceCount };
  }

  return { state: "improving", averageQuizPercent, evidenceCount };
}
