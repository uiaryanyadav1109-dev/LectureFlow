import "server-only";
import { getUserMemorySpace, isGeniffyConfigured } from "@/lib/geniffy/client";
import { GENIFFY_BRIEFING_BUDGET_CHARS } from "@/lib/geniffy/config";
import type { PersonalizedLearningContext, PersonalizedWeakness } from "@/lib/geniffy/types";
import { createClient } from "@/lib/supabase/server";
import { personalizedContextSchema } from "@/lib/validation/memory";
import { normalizeGeniffyMemory } from "@/services/memory/memory.service";

export async function retrievePersonalizedContext(params: {
  userId: string;
  topic: string;
  task: string;
}): Promise<PersonalizedLearningContext> {
  const supabase = await createClient();
  const { data: prefsRow } = await supabase
    .from("learner_preferences")
    .select("explanation_style, difficulty_level, session_minutes, learning_goals")
    .eq("user_id", params.userId)
    .maybeSingle();

  const explanationStyle = prefsRow?.explanation_style ?? "intuitive_analogies";
  const difficultyLevel = prefsRow?.difficulty_level ?? "intermediate";
  const sessionMinutes = prefsRow?.session_minutes ?? 30;
  const learningGoals = Array.isArray(prefsRow?.learning_goals)
    ? (prefsRow.learning_goals as string[])
    : [];

  let briefingSummary: string | null = null;
  let memoryAvailable = false;
  const weaknesses: PersonalizedWeakness[] = [];
  const recommendedApproach: string[] = [
    `Use ${explanationStyle.replace(/_/g, " ")} explanations at ${difficultyLevel} depth.`,
  ];

  if (isGeniffyConfigured()) {
    try {
      const space = getUserMemorySpace(params.userId);
      const cue = `${params.task}: ${params.topic}`.trim();

      const [briefing, matches] = await Promise.all([
        space.briefing({ cue, budgetChars: GENIFFY_BRIEFING_BUDGET_CHARS }),
        space.search(params.topic, { limit: 8 }),
      ]);

      memoryAvailable = true;
      briefingSummary = briefing.trim() ? briefing.trim() : null;

      const topicLower = params.topic.toLowerCase();
      for (const rawMem of matches) {
        const item = normalizeGeniffyMemory(rawMem);
        const matchesTopic =
          item.topic?.toLowerCase().includes(topicLower) ||
          item.text.toLowerCase().includes(topicLower);

        if (!matchesTopic) continue;

        if (item.category === "topic_progress" && item.sourceType === "verified_activity") {
          weaknesses.push({
            topic: item.topic ?? params.topic,
            area: item.text.slice(0, 180),
            evidence: "Verified learning activity",
          });
        }
      }

      if (weaknesses.length > 0) {
        recommendedApproach.push(
          `Address prior verified gaps in ${params.topic} with targeted examples.`
        );
      }
    } catch {
      memoryAvailable = false;
      briefingSummary = null;
    }
  }

  const context: PersonalizedLearningContext = {
    learner_preferences: {
      explanation_style: explanationStyle,
      difficulty_level: difficultyLevel,
      session_minutes: sessionMinutes,
    },
    learning_goals: learningGoals,
    relevant_weaknesses: weaknesses.slice(0, 5),
    recommended_approach: recommendedApproach,
    briefing_summary: briefingSummary,
    memory_available: memoryAvailable,
  };

  return personalizedContextSchema.parse(context);
}
