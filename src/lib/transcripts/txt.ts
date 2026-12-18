import type { RawCue } from "@/lib/transcripts/types";

function parseInlineTimestamp(line: string): { seconds: number | null; text: string } {
  const match = line.match(
    /^(?:\[|\()?(\d{1,2}):(\d{2})(?::(\d{2}))?(?:\]|\))?(?:\s*[-–]\s*|\s+)(.+)$/
  );
  if (!match) return { seconds: null, text: line };

  const first = Number(match[1]);
  const second = Number(match[2]);
  const third = match[3] !== undefined ? Number(match[3]) : null;
  const seconds = third !== null ? first * 3600 + second * 60 + third : first * 60 + second;

  return { seconds, text: match[4].trim() };
}

export function parsePlainText(raw: string): RawCue[] {
  const normalized = raw
    .replace(/^\uFEFF/, "")
    .replace(/\r\n/g, "\n")
    .replace(/\r/g, "\n");
  const lines = normalized
    .split("\n")
    .map((l) => l.trim())
    .filter(Boolean);
  const cues: RawCue[] = [];
  let buffer = "";

  const flushBuffer = () => {
    const trimmed = buffer.replace(/\s+/g, " ").trim();
    if (trimmed) {
      cues.push({ startSeconds: null, endSeconds: null, speaker: null, text: trimmed });
    }
    buffer = "";
  };

  for (const line of lines) {
    const { seconds, text } = parseInlineTimestamp(line);
    if (seconds !== null) {
      flushBuffer();
      cues.push({ startSeconds: seconds, endSeconds: null, speaker: null, text });
    } else {
      buffer = buffer ? `${buffer} ${text}` : text;
      if (buffer.length >= 450) {
        flushBuffer();
      }
    }
  }

  flushBuffer();
  return cues;
}
