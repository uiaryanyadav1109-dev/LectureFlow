import { createHash } from "crypto";
import path from "path";
import type { TranscriptSourceType } from "@/lib/transcripts/types";

export const MAX_TRANSCRIPT_BYTES = 5 * 1024 * 1024; // 5 MB
export const MIN_TRANSCRIPT_CHARS = 50;
export const MAX_TRANSCRIPT_CHARS = 250_000;

export const ALLOWED_UPLOAD_MIME_TYPES = new Set([
  "text/plain",
  "text/vtt",
  "application/x-subrip",
  "application/octet-stream",
  "",
]);

export function sanitizeFilename(rawName: string): string {
  const base = path.posix.basename(rawName.replace(/\\/g, "/"));
  const safe = base.replace(/[^a-zA-Z0-9._-]/g, "_").replace(/^\.+/, "");
  return (safe || "transcript.txt").slice(0, 120);
}

export function detectTranscriptType(filename: string): TranscriptSourceType | null {
  const lower = filename.toLowerCase();
  if (lower.endsWith(".srt")) return "srt";
  if (lower.endsWith(".vtt")) return "vtt";
  if (lower.endsWith(".txt")) return "txt";
  return null;
}

export function validateTranscriptContent(params: {
  sourceType: TranscriptSourceType;
  rawText: string;
  mimeType?: string;
}): { byteSize: number; contentHash: string } {
  if (params.mimeType && !ALLOWED_UPLOAD_MIME_TYPES.has(params.mimeType.toLowerCase())) {
    throw new Error(`Unsupported MIME type: ${params.mimeType}`);
  }

  const byteSize = new TextEncoder().encode(params.rawText).byteLength;
  if (byteSize > MAX_TRANSCRIPT_BYTES) {
    throw new Error("Transcript exceeds the 5 MB file size limit.");
  }

  if (params.rawText.includes("\u0000")) {
    throw new Error("Invalid binary content detected. Please upload valid UTF-8 text.");
  }

  const trimmed = params.rawText.trim();
  if (trimmed.length < MIN_TRANSCRIPT_CHARS) {
    throw new Error("Transcript or notes must contain at least 50 characters.");
  }
  if (trimmed.length > MAX_TRANSCRIPT_CHARS) {
    throw new Error("Transcript exceeds the 250,000 character limit.");
  }

  if (params.sourceType === "vtt" && !trimmed.replace(/^\uFEFF/, "").startsWith("WEBVTT")) {
    throw new Error("Invalid WebVTT file: missing WEBVTT header.");
  }

  if (params.sourceType === "srt" && !trimmed.includes("-->")) {
    throw new Error("Invalid SRT file: no subtitle timing ranges (-->) found.");
  }

  const contentHash = createHash("sha256").update(trimmed, "utf8").digest("hex");
  return { byteSize, contentHash };
}
