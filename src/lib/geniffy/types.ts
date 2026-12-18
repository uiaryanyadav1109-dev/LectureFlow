import type { ALLOWED_MEMORY_SOURCES, MEMORY_CATEGORIES } from "@/lib/geniffy/config";

export type MemoryCategory = (typeof MEMORY_CATEGORIES)[number];
export type AllowedMemorySource = (typeof ALLOWED_MEMORY_SOURCES)[number];

export interface NormalizedMemoryItem {
  id: number;
  text: string;
  category: MemoryCategory | "other";
  sourceType: "explicit" | "verified_activity" | "unknown";
  sourceId: string | null;
  status: string;
  learnedAt: string | null;
  saidAt: string | null;
  topic: string | null;
  labels: Record<string, string>;
}

export interface PersonalizedWeakness {
  topic: string;
  area: string;
  evidence: string;
}

export interface PersonalizedLearningContext {
  learner_preferences: {
    explanation_style: string;
    difficulty_level: string;
    session_minutes: number;
    programming_language?: string;
  };
  learning_goals: string[];
  relevant_weaknesses: PersonalizedWeakness[];
  recommended_approach: string[];
  briefing_summary: string | null;
  memory_available: boolean;
}

export interface MemoryOverviewData {
  connected: boolean;
  spaceId: string;
  statusMessage: string | null;
  totalMemories: number | null;
  memories: NormalizedMemoryItem[];
  preferences: {
    explanationStyle: string;
    difficultyLevel: string;
    sessionMinutes: number;
    learningGoals: string[];
  };
  recentEvents: Array<{
    id: string;
    category: string;
    source: string;
    operation: string;
    status: string;
    createdAt: string;
  }>;
}
