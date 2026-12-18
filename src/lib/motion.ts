/**
 * Centralized motion design tokens for LectureFlow.
 * Kept lightweight and GPU-composited (transform + opacity only).
 */
export const MOTION_DURATION_MS = {
  button: 150,
  icon: 180,
  card: 200,
  dropdown: 180,
  dialog: 220,
  page: 240,
  reveal: 420,
} as const;

export const MOTION_EASING = {
  easeOutExpo: "cubic-bezier(0.16, 1, 0.3, 1)",
  easeInFast: "cubic-bezier(0.4, 0, 1, 1)",
  standard: "cubic-bezier(0.2, 0, 0, 1)",
} as const;
