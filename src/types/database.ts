export type ExplanationStyle =
  | "intuitive_analogies"
  | "concise_bullet"
  | "step_by_step"
  | "rigorous_formal";

export type DifficultyLevel = "beginner" | "intermediate" | "advanced";

export type LectureStatus =
  | "draft"
  | "processing"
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
