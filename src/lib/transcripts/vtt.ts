import { parseTimestampToSeconds, validateTimestampRange } from "@/lib/transcripts/timestamps";
import type { RawCue } from "@/lib/transcripts/types";

export function parseVtt(raw: string): RawCue[] {
  const normalized = raw
    .replace(/^\uFEFF/, "")
    .replace(/\r\n/g, "\n")
    .replace(/\r/g, "\n");
  const blocks = normalized.split(/\n{2,}/);
  const cues: RawCue[] = [];

  for (const block of blocks) {
    const lines = block
      .split("\n")
      .map((l) => l.trim())
      .filter(Boolean);
    if (lines.length === 0) continue;

    const header = lines[0];
    if (
      header.startsWith("WEBVTT") ||
      header.startsWith("NOTE") ||
      header.startsWith("STYLE") ||
      header.startsWith("REGION")
    ) {
      continue;
    }

    const timingIdx = lines.findIndex((l) => l.includes("-->"));
    if (timingIdx === -1) continue;

    const [startRaw, endRaw] = lines[timingIdx].split("-->").map((p) => p.trim().split(/\s+/)[0]);
    const rawStart = startRaw ? parseTimestampToSeconds(startRaw) : null;
    const rawEnd = endRaw ? parseTimestampToSeconds(endRaw) : null;
    const range = validateTimestampRange(rawStart, rawEnd);
    const startSeconds = range.valid ? range.start : null;
    const endSeconds = range.valid ? range.end : null;

    const joined = lines.slice(timingIdx + 1).join(" ");
    const voiceMatch = joined.match(/<v\s+([^>]+)>/i);
    const speaker = voiceMatch ? voiceMatch[1].trim() : null;

    const cleaned = joined
      .replace(/<[^>]*>/g, "")
      .replace(/\s+/g, " ")
      .trim();

    if (!cleaned) continue;

    cues.push({
      startSeconds,
      endSeconds,
      speaker,
      text: cleaned,
    });
  }

  return cues;
}
