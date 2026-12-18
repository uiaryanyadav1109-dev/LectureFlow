import "server-only";
import type { Memory } from "geniffy";
import { MEMORY_CATEGORIES, spaceIdForUser } from "@/lib/geniffy/config";
import type { MemoryCategory, NormalizedMemoryItem } from "@/lib/geniffy/types";
import { createClient } from "@/lib/supabase/server";
import type { MemoryEvent } from "@/types/database";

export function normalizeGeniffyMemory(m: Memory): NormalizedMemoryItem {
  const labels = m.source?.labels ?? {};
  const rawCategory = labels.category;
  const category: MemoryCategory | "other" = MEMORY_CATEGORIES.includes(
    rawCategory as MemoryCategory
  )
    ? (rawCategory as MemoryCategory)
    : m.kind === "pref"
      ? "learning_preference"
      : "other";

  const rawSource = labels.source;
  const sourceType: NormalizedMemoryItem["sourceType"] =
    rawSource === "explicit_user_statement" ||
    rawSource === "confirmed_goal" ||
    rawSource === "confirmed_preference_update"
      ? "explicit"
      : rawSource === "verified_quiz_attempt" || rawSource === "completed_learning_activity"
        ? "verified_activity"
        : "unknown";

  return {
    id: m.id,
    text: m.text,
    category,
    sourceType,
    sourceId: m.source?.id ?? null,
    status: m.status,
    learnedAt: m.learned_at ?? null,
    saidAt: m.said_at ?? null,
    topic: labels.topic ?? m.about ?? null,
    labels,
  };
}

export async function recordMemoryEvent(params: {
  userId: string;
  category: MemoryEvent["category"];
  source: string;
  sourceId?: string | null;
  operation: MemoryEvent["operation"];
  status: MemoryEvent["status"];
  errorCode?: string | null;
}): Promise<void> {
  try {
    const supabase = await createClient();
    await supabase.from("memory_events").insert({
      user_id: params.userId,
      category: params.category,
      source: params.source,
      source_id: params.sourceId ?? null,
      operation: params.operation,
      status: params.status,
      error_code: params.errorCode ?? null,
    });
  } catch {
    // Audit logging must not crash user-facing flows if DB table is not migrated yet.
  }
}

export async function upsertMemoryProfile(params: {
  userId: string;
  status: "active" | "degraded" | "cleared";
  synced?: boolean;
}): Promise<void> {
  try {
    const supabase = await createClient();
    await supabase.from("memory_profiles").upsert(
      {
        user_id: params.userId,
        geniffy_space_id: spaceIdForUser(params.userId),
        status: params.status,
        ...(params.synced ? { last_synced_at: new Date().toISOString() } : {}),
      },
      { onConflict: "user_id" }
    );
  } catch {
    // Non-fatal if migration is pending.
  }
}
