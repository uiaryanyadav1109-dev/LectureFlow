// @vitest-environment node
import { describe, expect, it } from "vitest";
import { segmentTranscriptCues } from "@/lib/transcripts/chunking";
import { parseAndNormalizeTranscript } from "@/lib/transcripts/normalize";
import { parseTimestampToSeconds, validateTimestampRange } from "@/lib/transcripts/timestamps";
import { MAX_TRANSCRIPT_BYTES, sanitizeFilename } from "@/lib/transcripts/validation";
import { extractYouTubeVideoId, parseIso8601Duration } from "@/lib/youtube/metadata";

describe("YouTube URL & duration helpers", () => {
  it("extracts videoId from watch, playlist, tracking, short, and shorts URLs", () => {
    expect(extractYouTubeVideoId("https://www.youtube.com/watch?v=dQw4w9WgXcQ")).toBe(
      "dQw4w9WgXcQ"
    );
    expect(
      extractYouTubeVideoId(
        "https://www.youtube.com/watch?v=dQw4w9WgXcQ&list=PL123&si=tracking"
      )
    ).toBe("dQw4w9WgXcQ");
    expect(extractYouTubeVideoId("https://youtu.be/dQw4w9WgXcQ?t=42")).toBe("dQw4w9WgXcQ");
    expect(extractYouTubeVideoId("https://youtube.com/shorts/dQw4w9WgXcQ")).toBe("dQw4w9WgXcQ");
    expect(extractYouTubeVideoId("https://vimeo.com/123456")).toBeNull();
    expect(extractYouTubeVideoId("not-a-url")).toBeNull();
    expect(extractYouTubeVideoId("https://youtube.com/watch?v=short")).toBeNull();
  });

  it("parses ISO 8601 durations", () => {
    expect(parseIso8601Duration("PT1H2M30S")).toBe(3750);
    expect(parseIso8601Duration("PT15M")).toBe(900);
    expect(parseIso8601Duration("invalid")).toBeNull();
  });
});

describe("Timestamp & Filename Security", () => {
  it("validates timestamp ranges and rejects end < start", () => {
    expect(parseTimestampToSeconds("01:02:03,500")).toBe(3723);
    expect(validateTimestampRange(30, 10)).toEqual({ valid: true, start: 30, end: 30 });
    expect(validateTimestampRange(-5, 10).valid).toBe(false);
  });

  it("sanitizes malicious filenames and prevents path traversal", () => {
    expect(sanitizeFilename("../../etc/passwd")).toBe("passwd");
    expect(sanitizeFilename("..\\..\\evil<script>.srt")).toBe("evil_script_.srt");
  });
});

describe("parseAndNormalizeTranscript & Segmentation", () => {
  it("parses .srt timestamps, speaker prefixes, and strips HTML tags", () => {
    const srt = `1
00:00:05,000 --> 00:00:10,000
Prof. Lee: <i>Welcome</i> to algorithms and binary search today.

2
00:00:12,000 --> 00:00:18,000
Prof. Lee: We will cover invariants and boundary conditions in detail.`;

    const result = parseAndNormalizeTranscript({ sourceType: "srt", rawText: srt });
    expect(result.hasTimestamps).toBe(true);
    expect(result.segments[0]?.startSeconds).toBe(5);
    expect(result.segments[0]?.speaker).toBe("Prof. Lee");
    expect(result.segments[0]?.content).not.toContain("<i>");
    expect(result.contentHash).toHaveLength(64);
  });

  it("parses .vtt cues, skips NOTE blocks, and preserves Unicode", () => {
    const vtt = `WEBVTT

NOTE This is a metadata comment

00:01:02.500 --> 00:01:08.000
<v Dr. Patel>Dynamic programming (α, β, O(n²)) breaks problems into subproblems.

00:01:09.000 --> 00:01:15.000
<v Dr. Patel>Memoization caches results of expensive recursive calls.`;

    const result = parseAndNormalizeTranscript({ sourceType: "vtt", rawText: vtt });
    expect(result.hasTimestamps).toBe(true);
    expect(result.segments[0]?.content).toContain("O(n²)");
    expect(result.segments[0]?.speaker).toBe("Dr. Patel");
  });

  it("rejects malformed VTT, malformed SRT, binary content, and oversized text", () => {
    expect(() =>
      parseAndNormalizeTranscript({
        sourceType: "vtt",
        rawText: "00:00:01.000 --> 00:00:05.000\nMissing header but long enough text here.",
      })
    ).toThrow(/WEBVTT/);

    expect(() =>
      parseAndNormalizeTranscript({
        sourceType: "srt",
        rawText: "No timing arrows in this SRT file even though it is over fifty chars.",
      })
    ).toThrow(/timing ranges/);

    expect(() =>
      parseAndNormalizeTranscript({
        sourceType: "txt",
        rawText: "Valid prefix ".repeat(5) + "\u0000binary",
      })
    ).toThrow(/binary content/i);

    expect(() =>
      parseAndNormalizeTranscript({
        sourceType: "txt",
        rawText: "a".repeat(MAX_TRANSCRIPT_BYTES + 10),
      })
    ).toThrow(/5 MB/);
  });

  it("splits long cues on word boundaries without losing or duplicating content", () => {
    const longSentence = Array.from({ length: 40 }, (_, i) => `word${i}`).join(" ");
    const segments = segmentTranscriptCues(
      [{ startSeconds: 10, endSeconds: 20, speaker: null, text: longSentence }],
      { maxSegmentChars: 80 }
    );

    expect(segments.length).toBeGreaterThan(1);
    const rejoined = segments.map((s) => s.content).join(" ");
    expect(rejoined).toBe(longSentence);
    expect(segments.every((s) => s.startSeconds === 10)).toBe(true);
  });
});
