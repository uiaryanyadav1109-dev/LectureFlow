import { segmentTranscriptCues } from "@/lib/transcripts/chunking";
import { parseSrt } from "@/lib/transcripts/srt";
import { parsePlainText } from "@/lib/transcripts/txt";
import type {
  NormalizedSegment,
  NormalizedTranscript,
  RawCue,
  TranscriptSourceType,
} from "@/lib/transcripts/types";
import {
  MAX_TRANSCRIPT_BYTES,
  validateTranscriptContent,
} from "@/lib/transcripts/validation";
import { parseVtt } from "@/lib/transcripts/vtt";

export { MAX_TRANSCRIPT_BYTES };

export interface NormalizedTranscriptWithHash extends NormalizedTranscript {
  contentHash: string;
}

export function parseAndNormalizeTranscript(params: {
  sourceType: TranscriptSourceType;
  rawText: string;
  mimeType?: string;
  maxSegmentChars?: number;
}): NormalizedTranscriptWithHash {
  const { byteSize, contentHash } = validateTranscriptContent({
    sourceType: params.sourceType,
    rawText: params.rawText,
    mimeType: params.mimeType,
  });

  let cues: RawCue[];
  switch (params.sourceType) {
    case "srt":
      cues = parseSrt(params.rawText);
      break;
    case "vtt":
      cues = parseVtt(params.rawText);
      break;
    case "txt":
    case "pasted_notes":
      cues = parsePlainText(params.rawText);
      break;
  }

  const segments: NormalizedSegment[] = segmentTranscriptCues(cues, {
    maxSegmentChars: params.maxSegmentChars,
  });

  if (segments.length === 0) {
    throw new Error("No readable transcript segments were found in the provided input.");
  }

  const hasTimestamps = segments.some((s) => s.startSeconds !== null);
  return { segments, hasTimestamps, byteSize, contentHash };
}
