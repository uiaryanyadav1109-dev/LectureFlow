import "server-only";
import { getUserMemorySpace, isGeniffyConfigured, mapGeniffyError } from "@/lib/geniffy/client";
import { createClient } from "@/lib/supabase/server";
import { memoryPreferencesUpdateSchema, memoryWriteSchema } from "@/lib/validation/memory";
import { recordMemoryEvent, upsertMemoryProfile } from "@/services/memory/memory.service";

const SENSITIVE_PATTERN = /(sk-[a-zA-Z0-9]{16,}|GENIFFY_API_KEY|SUPABASE_SERVICE_ROLE_KEY)/;

export interface MemoryWriteResult {
  saved: boolean;
  sourceId: string | null;
  status: "learned" | "reading" | "waiting" | "skipped" | "failed";
  error?: string;
}

export async function writeLearnerMemory(
  userId: string,
  rawInput: unknown
): Promise<MemoryWriteResult> {
  const parsed = memoryWriteSchema.safeParse(rawInput);
  if (!parsed.success) {
    return {
      saved: false,
      sourceId: null,
      status: "failed",
      error: parsed.error.issues[0]?.message ?? "Invalid memory payload.",
    };
  }

  const input = parsed.data;
  if (SENSITIVE_PATTERN.test(input.text)) {
    return {
      saved: false,
      sourceId: null,
      status: "failed",
      error: "Memory content cannot contain credentials or API keys.",
    };
  }

  if (!isGeniffyConfigured()) {
    await recordMemoryEvent({
      userId,
      category: input.category,
      source: input.source,
      sourceId: input.sourceId ?? null,
      operation: "add",
      status: "skipped",
      errorCode: "GENIFFY_NOT_CONFIGURED",
    });
    return {
      saved: false,
      sourceId: null,
      status: "skipped",
      error: "Geniffy API key is not configured.",
    };
  }

  try {
    const space = getUserMemorySpace(userId);
    const labels: Record<string, string> = {
      user_id: userId,
      category: input.category,
      source: input.source,
      created_at: new Date().toISOString(),
    };
    if (input.sourceId) labels.source_id = input.sourceId;
    if (input.topic) labels.topic = input.topic;

    const source = await space.memories.add({
      text: input.text,
      title: input.title,
      externalId: input.externalId,
      labels,
    });

    await Promise.all([
      recordMemoryEvent({
        userId,
        category: input.category,
        source: input.source,
        sourceId: source.id,
        operation: "add",
        status: "succeeded",
      }),
      upsertMemoryProfile({ userId, status: "active", synced: true }),
    ]);

    return {
      saved: true,
      sourceId: source.id,
      status: source.status === "failed" ? "failed" : source.status,
    };
  } catch (err) {
    const mapped = mapGeniffyError(err);
    await Promise.all([
      recordMemoryEvent({
        userId,
        category: input.category,
        source: input.source,
        sourceId: input.sourceId ?? null,
        operation: "add",
        status: "failed",
        errorCode: mapped.code,
      }),
      upsertMemoryProfile({ userId, status: "degraded" }),
    ]);

    return {
      saved: false,
      sourceId: null,
      status: "failed",
      error: mapped.message,
    };
  }
}

export async function syncPreferencesToMemory(userId: string, rawInput: unknown) {
  const parsed = memoryPreferencesUpdateSchema.safeParse(rawInput);
  if (!parsed.success) {
    throw new Error(parsed.error.issues[0]?.message ?? "Invalid preferences payload.");
  }

  const prefs = parsed.data;
  const supabase = await createClient();

  const { error: dbError } = await supabase.from("learner_preferences").upsert(
    {
      user_id: userId,
      explanation_style: prefs.explanationStyle,
      difficulty_level: prefs.difficultyLevel,
      session_minutes: prefs.sessionMinutes,
      learning_goals: prefs.learningGoals,
    },
    { onConflict: "user_id" }
  );

  if (dbError) {
    throw new Error("Unable to save learner preferences.");
  }

  const prefLines = [
    `Explicit learner preference: explanation style is ${prefs.explanationStyle.replace(/_/g, " ")}.`,
    `Preferred difficulty level is ${prefs.difficultyLevel}.`,
    `Preferred study session length is ${prefs.sessionMinutes} minutes.`,
    prefs.preferredLanguage
      ? `Preferred programming language for examples: ${prefs.preferredLanguage}.`
      : "",
    prefs.explicitInstruction ? `Explicit study instruction: ${prefs.explicitInstruction}.` : "",
  ]
    .filter(Boolean)
    .join(" ");

  const prefWrite = await writeLearnerMemory(userId, {
    category: "learning_preference",
    source: "confirmed_preference_update",
    title: "Learner Study Preferences",
    externalId: `prefs-${userId}`,
    text: prefLines,
  });

  let goalWrite: MemoryWriteResult | null = null;
  if (prefs.learningGoals.length > 0) {
    goalWrite = await writeLearnerMemory(userId, {
      category: "learning_goal",
      source: "confirmed_goal",
      title: "Confirmed Learning Goals",
      externalId: `goals-${userId}`,
      text: `Confirmed learner goals: ${prefs.learningGoals.join("; ")}.`,
    });
  }

  return {
    preferencesSaved: true,
    geniffySynced: prefWrite.saved && (goalWrite ? goalWrite.saved : true),
    geniffyError: prefWrite.error ?? goalWrite?.error ?? null,
  };
}
