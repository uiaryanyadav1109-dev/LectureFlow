// @vitest-environment node
import { describe, expect, it } from "vitest";
import { parseAndNormalizeTranscript } from "@/lib/transcripts/normalize";
import { extractYouTubeVideoId, parseIso8601Duration } from "@/lib/youtube/metadata";

describe("YouTube URL & duration helpers", () => {
  it("extracts 11-char videoId from standard, short, and shorts URLs", () => {
    expect(extractYouTubeVideoId("https://www.youtube.com/watch?v=dQw4w9WgXcQ")).toBe(
      "dQw4w9WgXcQ"
    );
    expect(extractYouTubeVideoId("https://youtu.be/dQw4w9WgXcQ?t=42")).toBe("dQw4w9WgXcQ");
    expect(extractYouTubeVideoId("https://youtube.com/shorts/dQw4w9WgXcQ")).toBe("dQw4w9WgXcQ");
    expect(extractYouTubeVideoId("https://example.com/video")).toBeNull();
  });

  it("parses ISO 8601 durations", () => {
    expect(parseIso8601Duration("PT1H2M30S")).toBe(3750);
    expect(parseIso8601Duration("PT15M")).toBe(900);
    expect(parseIso8601Duration("invalid")).toBeNull();
  });
});

describe("parseAndNormalizeTranscript", () => {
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
  });

  it("parses .vtt cues, skips NOTE blocks, and extracts <v Speaker> tags", () => {
    const vtt = `WEBVTT

NOTE This is a metadata comment

00:01:02.500 --> 00:01:08.000
<v Dr. Patel>Dynamic programming breaks problems into overlapping subproblems.

00:01:09.000 --> 00:01:15.000
<v Dr. Patel>Memoization caches results of expensive recursive calls.`;

    const result = parseAndNormalizeTranscript({ sourceType: "vtt", rawText: vtt });
    expect(result.hasTimestamps).toBe(true);
    expect(result.segments[0]?.startSeconds).toBe(62);
    expect(result.segments[0]?.speaker).toBe("Dr. Patel");
    expect(result.segments[0]?.content).not.toContain("metadata comment");
  });

  it("parses .txt inline timestamps and strips script tags", () => {
    const txt = `[02:15] Today we study hash tables and collision resolution.
[03:40] <script>alert(1)</script>Chaining stores colliding keys in linked buckets.`;

    const result = parseAndNormalizeTranscript({ sourceType: "txt", rawText: txt });
    expect(result.hasTimestamps).toBe(true);
    expect(result.segments[0]?.startSeconds).toBe(135);
    expect(result.segments.some((s) => s.content.includes("alert(1)"))).toBe(false);
  });

  it("rejects binary null-byte content and short inputs", () => {
    expect(() =>
      parseAndNormalizeTranscript({
        sourceType: "txt",
        rawText: "Short text",
      })
    ).toThrow(/at least 50 characters/);

    expect(() =>
      parseAndNormalizeTranscript({
        sourceType: "txt",
        rawText: "Valid length prefix ".repeat(5) + "\u0000binary",
      })
    ).toThrow(/binary content/i);
  });
});
