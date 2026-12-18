export type ExplanationStyle =
  "intuitive_analogies" | "concise_bullet" | "step_by_step" | "rigorous_formal";

export type DifficultyLevel = "beginner" | "intermediate" | "advanced";

export type LectureStatus =
  | "draft"
  | "validating"
  | "uploading"
  | "processing"
  | "needs_transcript"
  | "ready"
  | "generating"
  | "completed"
  | "failed";

export type LectureSourceKind = "youtube" | "transcript_file" | "pasted_notes";

export interface Profile {
  id: string;
  email: string;
  full_name: string | null;
  avatar_url: string | null;
  geniffy_space_id: string;
  created_at: string;
  updated_at: string;
}

export interface LearnerPreferences {
  id: string;
  user_id: string;
  explanation_style: ExplanationStyle;
  difficulty_level: DifficultyLevel;
  session_minutes: number;
  learning_goals: string[];
  updated_at: string;
}

export interface Lecture {
  id: string;
  user_id: string;
  title: string;
  description: string | null;
  source_kind: LectureSourceKind;
  youtube_video_id: string | null;
  youtube_url: string | null;
  channel_name: string | null;
  thumbnail_url: string | null;
  duration_seconds: number | null;
  status: LectureStatus;
  error_message: string | null;
  created_at: string;
  updated_at: string;
}

export interface LearningProgress {
  id: string;
  user_id: string;
  topic_name: string;
  attempts_count: number;
  correct_count: number;
  mastery_score: number;
  status: "weak" | "developing" | "mastered";
  last_studied_at: string;
}

export interface RevisionTask {
  id: string;
  user_id: string;
  lecture_id: string | null;
  topic_name: string;
  reason: string;
  priority: "high" | "medium" | "low";
  due_date: string;
  status: "pending" | "completed" | "dismissed";
  created_at: string;
}

export interface MemoryProfile {
  id: string;
  user_id: string;
  geniffy_space_id: string;
  status: "active" | "degraded" | "cleared";
  last_synced_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface MemoryEvent {
  id: string;
  user_id: string;
  category:
    | "learning_preference"
    | "learning_goal"
    | "topic_progress"
    | "learning_history"
    | "explicit_instruction"
    | "system";
  source: string;
  source_id: string | null;
  operation: "add" | "delete_item" | "forget_space" | "sync_preferences";
  status: "succeeded" | "failed" | "skipped";
  error_code: string | null;
  created_at: string;
}
