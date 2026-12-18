export type TranscriptSourceType = "srt" | "vtt" | "txt" | "pasted_notes";

export interface RawCue {
  startSeconds: number | null;
  endSeconds: number | null;
  speaker: string | null;
  text: string;
}

export interface NormalizedSegment {
  segmentIndex: number;
  startSeconds: number | null;
  endSeconds: number | null;
  speaker: string | null;
  content: string;
}

export interface NormalizedTranscript {
  segments: NormalizedSegment[];
  hasTimestamps: boolean;
  byteSize: number;
}
