import "server-only";

export const DEFAULT_OPENAI_MODEL = "gpt-4o-mini";
export const OPENAI_TIMEOUT_MS = 45_000;
export const OPENAI_MAX_RETRIES = 1;

// ~7,000 tokens single-pass threshold (approx 4 chars/token)
export const MAX_SINGLE_PASS_CHARS = 28_000;
export const CHUNK_MAX_CHARS = 16_000;
export const CHUNK_OVERLAP_SEGMENTS = 2;
export const MAX_TRANSCRIPT_SEGMENTS_PER_JOB = 600;
