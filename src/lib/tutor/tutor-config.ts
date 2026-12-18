export const TEACHING_MODES = [
  "beginner",
  "standard",
  "exam_prep",
  "deep_learning",
  "practice",
] as const;

export type TeachingMode = (typeof TEACHING_MODES)[number];

export const TEACHING_MODE_LABELS: Record<TeachingMode, string> = {
  beginner: "Beginner Mode",
  standard: "Standard Mode",
  exam_prep: "Exam Prep Mode",
  deep_learning: "Deep Learning Mode",
  practice: "Practice Mode",
};

export const MAX_TUTOR_MESSAGE_CHARS = 2000;
export const MAX_HISTORY_MESSAGES = 10;
export const MAX_RETRIEVED_SEGMENTS = 8;
