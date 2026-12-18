import "server-only";
import {
  getGeniffyClient,
  getUserMemorySpace,
  isGeniffyConfigured,
  mapGeniffyError,
} from "@/lib/geniffy/client";
import { spaceIdForUser } from "@/lib/geniffy/config";
import type { MemoryOverviewData, NormalizedMemoryItem } from "@/lib/geniffy/types";
import { createClient } from "@/lib/supabase/server";
import {
  normalizeGeniffyMemory,
  recordMemoryEvent,
  upsertMemoryProfile,
} from "@/services/memory/memory.service";

export async function getMemoryOverview(userId: string): Promise<MemoryOverviewData> {
  const spaceId = spaceIdForUser(userId);
  const supabase = await createClient();

  const [prefsRes, eventsRes] = await Promise.all([
    supabase
      .from("learner_preferences")
      .select("explanation_style, difficulty_level, session_minutes, learning_goals")
      .eq("user_id", userId)
      .maybeSingle(),
    supabase
      .from("memory_events")
      .select("id, category, source, operation, status, created_at")
      .eq("user_id", userId)
      .order("created_at", { ascending: false })
      .limit(10),
  ]);

  const preferences = {
    explanationStyle: prefsRes.data?.explanation_style ?? "intuitive_analogies",
    difficultyLevel: prefsRes.data?.difficulty_level ?? "intermediate",
    sessionMinutes: prefsRes.data?.session_minutes ?? 30,
    learningGoals: Array.isArray(prefsRes.data?.learning_goals)
      ? (prefsRes.data.learning_goals as string[])
      : [],
  };

  const recentEvents = (eventsRes.data ?? []).map((ev) => ({
    id: ev.id as string,
    category: ev.category as string,
    source: ev.source as string,
    operation: ev.operation as string,
    status: ev.status as string,
    createdAt: ev.created_at as string,
  }));

  if (!isGeniffyConfigured()) {
    return {
      connected: false,
      spaceId,
      statusMessage: "GENIFFY_API_KEY is not configured on the server.",
      totalMemories: null,
      memories: [],
      preferences,
      recentEvents,
    };
  }

  try {
    const space = getUserMemorySpace(userId);
    const page = await space.memories.list({ limit: 50 });
    const memories = page.memories.map(normalizeGeniffyMemory);

    return {
      connected: true,
      spaceId,
      statusMessage: null,
      totalMemories: page.total,
      memories,
      preferences,
      recentEvents,
    };
  } catch (err) {
    const mapped = mapGeniffyError(err);
    return {
      connected: false,
      spaceId,
      statusMessage: mapped.message,
      totalMemories: null,
      memories: [],
      preferences,
      recentEvents,
    };
  }
}

export async function searchUserMemories(
  userId: string,
  params: { query: string; category?: string; limit: number }
): Promise<{ connected: boolean; results: NormalizedMemoryItem[]; error?: string }> {
  if (!isGeniffyConfigured()) {
    return { connected: false, results: [], error: "Geniffy API key is not configured." };
  }

  try {
    const space = getUserMemorySpace(userId);
    const labels = params.category ? { category: params.category } : undefined;
    const memories = await space.search(params.query, {
      limit: params.limit,
      labels,
    });

    return {
      connected: true,
      results: memories.map(normalizeGeniffyMemory),
    };
  } catch (err) {
    const mapped = mapGeniffyError(err);
    return {
      connected: false,
      results: [],
      error: mapped.message,
    };
  }
}

export async function forgetMemoryItem(
  userId: string,
  params: { memoryId?: number; sourceId?: string }
): Promise<{ deleted: boolean; error?: string }> {
  if (!isGeniffyConfigured()) {
    return { deleted: false, error: "Geniffy API key is not configured." };
  }

  try {
    const space = getUserMemorySpace(userId);
    if (params.memoryId !== undefined) {
      await space.memories.delete(params.memoryId);
    } else if (params.sourceId) {
      await space.sources.delete(params.sourceId);
    }

    await recordMemoryEvent({
      userId,
      category: "system",
      source: "user_forget_request",
      sourceId: params.sourceId ?? String(params.memoryId ?? ""),
      operation: "delete_item",
      status: "succeeded",
    });

    return { deleted: true };
  } catch (err) {
    const mapped = mapGeniffyError(err);
    await recordMemoryEvent({
      userId,
      category: "system",
      source: "user_forget_request",
      sourceId: params.sourceId ?? String(params.memoryId ?? ""),
      operation: "delete_item",
      status: "failed",
      errorCode: mapped.code,
    });

    return { deleted: false, error: mapped.message };
  }
}

export async function forgetAllUserMemory(
  userId: string
): Promise<{ purged: boolean; partialFailure?: string }> {
  const spaceId = spaceIdForUser(userId);
  let geniffyPurged = false;
  let geniffyError: string | undefined;

  if (isGeniffyConfigured()) {
    try {
      const client = getGeniffyClient();
      await client.forgetSpace(spaceId);
      geniffyPurged = true;
    } catch (err) {
      const mapped = mapGeniffyError(err);
      geniffyError = mapped.message;
    }
  } else {
    geniffyError = "Geniffy API key is not configured.";
  }

  const supabase = await createClient();
  // Reset application-side learning goals and record non-sensitive erasure event
  await supabase
    .from("learner_preferences")
    .update({ learning_goals: [] })
    .eq("user_id", userId);

  await Promise.all([
    upsertMemoryProfile({
      userId,
      status: geniffyPurged ? "cleared" : "degraded",
    }),
    recordMemoryEvent({
      userId,
      category: "system",
      source: "user_forget_all_request",
      operation: "forget_space",
      status: geniffyPurged ? "succeeded" : "failed",
      errorCode: geniffyPurged ? null : "FORGET_SPACE_FAILED",
    }),
  ]);

  return {
    purged: geniffyPurged,
    partialFailure: geniffyError,
  };
}
