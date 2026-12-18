import "server-only";
import type { PersonalizedLearningContext } from "@/lib/geniffy/types";
import { retrievePersonalizedContext } from "@/services/memory/memory-retrieval.service";
import { writeLearnerMemory } from "@/services/memory/memory-write.service";

export async function getTutorPersonalization(
  userId: string,
  topic: string
): Promise<PersonalizedLearningContext | null> {
  try {
    return await retrievePersonalizedContext({
      userId,
      topic: topic || "General study",
      task: "AI Tutor conversation",
    });
  } catch {
    return null;
  }
}

export async function saveExplicitTutorFeedback(
  userId: string,
  input: {
    kind: "preference" | "goal" | "struggle";
    statement: string;
    topic?: string;
  }
) {
  if (input.kind === "goal") {
    return writeLearnerMemory(userId, {
      category: "learning_goal",
      source: "confirmed_goal",
      topic: input.topic,
      title: "Tutor Learning Goal",
      text: `Explicit learner goal: ${input.statement}`,
    });
  }

  if (input.kind === "preference") {
    return writeLearnerMemory(userId, {
      category: "explicit_instruction",
      source: "explicit_user_statement",
      topic: input.topic,
      title: "Tutor Study Preference",
      text: `Explicit learner preference: ${input.statement}`,
    });
  }

  // Conversational struggle is explicitly tagged as self-reported, distinct from verified quiz outcomes
  return writeLearnerMemory(userId, {
    category: "explicit_instruction",
    source: "explicit_user_statement",
    topic: input.topic,
    title: `Self-reported difficulty${input.topic ? `: ${input.topic}` : ""}`,
    text: `Learner explicitly reported difficulty (unverified by quiz): ${input.statement}`,
  });
}
