import type { NormalizedSegment, RawCue } from "@/lib/transcripts/types";

export const DEFAULT_MAX_SEGMENT_CHARS = 900;

function sanitizeCueText(text: string): string {
  return text
    .replace(/<script[\s\S]*?>[\s\S]*?<\/script>/gi, "")
    .replace(/<[^>]+>/g, "")
    .replace(/\s+/g, " ")
    .trim();
}

function splitLongTextOnWordBoundary(text: string, maxChars: number): string[] {
  if (text.length <= maxChars) return [text];

  const words = text.split(/\s+/);
  const chunks: string[] = [];
  let current = "";

  for (const word of words) {
    if (!current) {
      current = word;
    } else if (current.length + 1 + word.length <= maxChars) {
      current = `${current} ${word}`;
    } else {
      chunks.push(current);
      current = word;
    }
  }

  if (current) {
    chunks.push(current);
  }

  return chunks;
}

export function segmentTranscriptCues(
  cues: RawCue[],
  options?: { maxSegmentChars?: number }
): NormalizedSegment[] {
  const maxChars = options?.maxSegmentChars ?? DEFAULT_MAX_SEGMENT_CHARS;
  const merged: RawCue[] = [];

  for (const cue of cues) {
    const cleanedText = sanitizeCueText(cue.text);
    if (!cleanedText) continue;

    const prev = merged[merged.length - 1];
    const prevWords = prev ? prev.text.split(/\s+/).length : 999;
    const withinWindow =
      prev &&
      prev.startSeconds !== null &&
      cue.startSeconds !== null &&
      cue.startSeconds >= prev.startSeconds &&
      cue.startSeconds - prev.startSeconds <= 15;

    const canMerge =
      prev &&
      prev.speaker === cue.speaker &&
      prevWords < 15 &&
      prev.text.length + 1 + cleanedText.length <= maxChars &&
      (withinWindow || (prev.startSeconds === null && cue.startSeconds === null));

    if (canMerge) {
      prev.text = `${prev.text} ${cleanedText}`.trim();
      prev.endSeconds = cue.endSeconds ?? prev.endSeconds;
    } else {
      merged.push({
        startSeconds: cue.startSeconds,
        endSeconds: cue.endSeconds,
        speaker: cue.speaker,
        text: cleanedText,
      });
    }
  }

  const finalSegments: NormalizedSegment[] = [];
  for (const cue of merged) {
    const parts = splitLongTextOnWordBoundary(cue.text, maxChars);
    for (const part of parts) {
      finalSegments.push({
        segmentIndex: finalSegments.length,
        startSeconds: cue.startSeconds,
        endSeconds: cue.endSeconds,
        speaker: cue.speaker,
        content: part,
      });
    }
  }

  return finalSegments;
}
