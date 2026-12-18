export type ReviewRating = "again" | "hard" | "good" | "easy";
export type CardMasteryStatus = "unseen" | "review" | "known";

export interface SrsStateInput {
  rating: ReviewRating;
  reviewCount: number;
  intervalDays: number;
  easeFactor: number;
  now?: Date;
}

export interface SrsStateResult {
  reviewCount: number;
  intervalDays: number;
  easeFactor: number;
  masteryStatus: CardMasteryStatus;
  lastReviewedAt: string;
  nextReviewAt: string;
}

const MIN_EASE_FACTOR = 1.3;
const MAX_INTERVAL_DAYS = 180;

/**
 * Deterministic SM-2-inspired spaced repetition scheduler.
 * Limitations: Self-reported recall ratings do not guarantee objective mastery,
 * and intervals are bounded to [0..180] days for course-length study cycles.
 */
export function calculateNextReview(input: SrsStateInput): SrsStateResult {
  const now = input.now ?? new Date();
  const prevInterval = Math.max(0, input.intervalDays);
  const prevEase = Math.max(MIN_EASE_FACTOR, input.easeFactor || 2.5);

  let nextInterval: number;
  let nextEase = prevEase;
  let nextReviewCount = input.reviewCount + 1;
  let masteryStatus: CardMasteryStatus;

  switch (input.rating) {
    case "again":
      nextInterval = 0; // Due again within 10 minutes
      nextReviewCount = 0;
      nextEase = Math.max(MIN_EASE_FACTOR, Number((prevEase - 0.2).toFixed(2)));
      masteryStatus = "review";
      break;
    case "hard":
      nextInterval = prevInterval <= 1 ? 1 : Math.max(1, Math.round(prevInterval * 1.2));
      nextEase = Math.max(MIN_EASE_FACTOR, Number((prevEase - 0.15).toFixed(2)));
      masteryStatus = "review";
      break;
    case "good":
      if (prevInterval === 0) {
        nextInterval = 1;
      } else if (prevInterval === 1) {
        nextInterval = 6;
      } else {
        nextInterval = Math.round(prevInterval * prevEase);
      }
      masteryStatus = nextInterval >= 6 ? "known" : "review";
      break;
    case "easy":
      if (prevInterval === 0) {
        nextInterval = 4;
      } else {
        nextInterval = Math.round(prevInterval * prevEase * 1.3);
      }
      nextEase = Number((prevEase + 0.15).toFixed(2));
      masteryStatus = "known";
      break;
  }

  nextInterval = Math.min(MAX_INTERVAL_DAYS, nextInterval);

  const nextDate = new Date(now.getTime());
  if (input.rating === "again") {
    nextDate.setUTCMinutes(nextDate.getUTCMinutes() + 10);
  } else {
    nextDate.setUTCDate(nextDate.getUTCDate() + nextInterval);
  }

  return {
    reviewCount: nextReviewCount,
    intervalDays: nextInterval,
    easeFactor: nextEase,
    masteryStatus,
    lastReviewedAt: now.toISOString(),
    nextReviewAt: nextDate.toISOString(),
  };
}
