import "server-only";

export const GENIFFY_SPACE_PREFIX = "lectureflow_user_";
export const GENIFFY_TIMEOUT_MS = 12_000;
export const GENIFFY_MAX_RETRIES = 1;
export const GENIFFY_BRIEFING_BUDGET_CHARS = 2_400;

export const MEMORY_CATEGORIES = [
  "learning_preference",
  "learning_goal",
  "topic_progress",
  "learning_history",
  "explicit_instruction",
] as const;

export const ALLOWED_MEMORY_SOURCES = [
  "explicit_user_statement",
  "verified_quiz_attempt",
  "completed_learning_activity",
  "confirmed_goal",
  "confirmed_preference_update",
] as const;

export function spaceIdForUser(userId: string): string {
  const sanitized = userId.trim();
  if (!sanitized || !/^[a-zA-Z0-9._@-]+$/.test(sanitized)) {
    throw new Error("Invalid userId for Geniffy space isolation");
  }
  return `${GENIFFY_SPACE_PREFIX}${sanitized}`.slice(0, 128);
}
