import { parseTimestampToSeconds, validateTimestampRange } from "@/lib/transcripts/timestamps";
import type { RawCue } from "@/lib/transcripts/types";

function stripTags(text: string): string {
  return text
    .replace(/<[^>]*>/g, "")
    .replace(/\s+/g, " ")
    .trim();
}

function extractSpeakerPrefix(text: string): { speaker: string | null; cleaned: string } {
  const match = text.match(/^([A-Z][a-zA-Z0-9 .'-]{1,35}):\s+(.+)$/);
  if (!match) return { speaker: null, cleaned: text };
  return { speaker: match[1].trim(), cleaned: match[2].trim() };
}

export function parseSrt(raw: string): RawCue[] {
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

    const timingLineIdx = lines.findIndex((l) => l.includes("-->"));
    if (timingLineIdx === -1) continue;

    const [startRaw, endRaw] = lines[timingLineIdx]
      .split("-->")
      .map((p) => p.trim().split(/\s+/)[0]);
    const rawStart = startRaw ? parseTimestampToSeconds(startRaw) : null;
    const rawEnd = endRaw ? parseTimestampToSeconds(endRaw) : null;
    const range = validateTimestampRange(rawStart, rawEnd);
    const startSeconds = range.valid ? range.start : null;
    const endSeconds = range.valid ? range.end : null;

    const bodyRaw = stripTags(lines.slice(timingLineIdx + 1).join(" "));
    if (!bodyRaw) continue;

    const { speaker, cleaned } = extractSpeakerPrefix(bodyRaw);
    cues.push({
      startSeconds,
      endSeconds,
      speaker,
      text: cleaned,
    });
  }

  return cues;
}
