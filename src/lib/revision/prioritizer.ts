export type EvidenceCategory =
  | "verified_weak"
  | "needs_practice"
  | "insufficient_data"
  | "user_priority";

export type TaskPriority = "high" | "medium" | "low";

export interface TopicEvidenceInput {
  topic: string;
  quizAccuracyPercent: number | null;
  quizAttemptsCount: number;
  againOrHardFlashcardCount: number;
  overdueFlashcardCount: number;
  daysSinceLastStudied: number | null;
  daysUntilExam: number | null;
  userImportance: "high" | "medium" | "low";
}

export interface PrioritizedTopic {
  topic: string;
  priority: TaskPriority;
  score: number;
  evidenceCategory: EvidenceCategory;
  reason: string;
}

/**
 * Deterministic, explainable topic prioritization engine.
 * Never fabricates quiz evidence: explanations strictly reflect the input metrics.
 */
export function prioritizeTopics(inputs: TopicEvidenceInput[]): PrioritizedTopic[] {
  return inputs
    .map((item) => {
      let score = 0;
      const reasons: string[] = [];
      let evidenceCategory: EvidenceCategory = "insufficient_data";

      // 1. Verified quiz performance
      if (item.quizAttemptsCount > 0 && item.quizAccuracyPercent !== null) {
        if (item.quizAccuracyPercent < 60) {
          score += 45;
          evidenceCategory = "verified_weak";
          reasons.push(`recent quiz accuracy is ${item.quizAccuracyPercent}%`);
        } else if (item.quizAccuracyPercent < 80) {
          score += 22;
          evidenceCategory = "needs_practice";
          reasons.push(`quiz accuracy is ${item.quizAccuracyPercent}%`);
        } else {
          score += 5;
          evidenceCategory = "needs_practice";
        }
      }

      // 2. Flashcard difficulty & overdue reviews
      if (item.againOrHardFlashcardCount > 0) {
        score += Math.min(25, item.againOrHardFlashcardCount * 8);
        if (evidenceCategory === "insufficient_data") evidenceCategory = "needs_practice";
        reasons.push(`${item.againOrHardFlashcardCount} card(s) rated Again/Hard`);
      }

      if (item.overdueFlashcardCount > 0) {
        score += Math.min(20, item.overdueFlashcardCount * 5);
        if (evidenceCategory === "insufficient_data") evidenceCategory = "needs_practice";
        reasons.push(`${item.overdueFlashcardCount} overdue flashcard(s)`);
      }

      // 3. Recency decay
      if (item.daysSinceLastStudied !== null && item.daysSinceLastStudied >= 5) {
        score += Math.min(15, item.daysSinceLastStudied * 2);
        reasons.push(`not reviewed in ${item.daysSinceLastStudied} days`);
      }

      // 4. Exam proximity boost
      if (item.daysUntilExam !== null && item.daysUntilExam <= 14 && item.daysUntilExam >= 0) {
        score += item.daysUntilExam <= 5 ? 20 : 10;
        reasons.push(`exam in ${item.daysUntilExam} day(s)`);
      }

      // 5. Explicit learner importance
      if (item.userImportance === "high") {
        score += 20;
        if (evidenceCategory === "insufficient_data") evidenceCategory = "user_priority";
        reasons.push("marked high importance by you");
      } else if (item.userImportance === "medium") {
        score += 8;
      }

      const priority: TaskPriority = score >= 45 ? "high" : score >= 20 ? "medium" : "low";
      const reasonText =
        reasons.length > 0
          ? `${item.topic} — ${priority} priority because ${reasons.join(", ")}.`
          : `${item.topic} — insufficient performance data yet; scheduled for baseline review.`;

      return {
        topic: item.topic,
        priority,
        score,
        evidenceCategory,
        reason: reasonText,
      };
    })
    .sort((a, b) => b.score - a.score);
}
