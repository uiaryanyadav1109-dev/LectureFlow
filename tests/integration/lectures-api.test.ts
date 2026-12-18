// @vitest-environment node
import { afterEach, describe, expect, it, vi } from "vitest";

const { mockGetCurrentUser, mockCreateLecture, mockIngestTranscript, mockFetchMeta } =
  vi.hoisted(() => ({
    mockGetCurrentUser: vi.fn(),
    mockCreateLecture: vi.fn(),
    mockIngestTranscript: vi.fn(),
    mockFetchMeta: vi.fn(),
  }));

vi.mock("@/lib/auth/session", () => ({
  getCurrentUser: mockGetCurrentUser,
}));

vi.mock("@/services/lectures/lecture.service", () => ({
  listUserLectures: vi.fn(async () => []),
  createLecture: mockCreateLecture,
  ingestTranscriptForLecture: mockIngestTranscript,
  getLectureDetail: vi.fn(),
  deleteLecture: vi.fn(),
}));

vi.mock("@/lib/youtube/metadata", () => ({
  fetchYouTubeMetadata: mockFetchMeta,
}));

import { POST as postLecture } from "@/app/api/lectures/route";
import { POST as postTranscript } from "@/app/api/lectures/[id]/transcript/route";
import { POST as postYoutubeMeta } from "@/app/api/lectures/youtube-metadata/route";

describe("Lectures & Transcript API routes", () => {
  afterEach(() => {
    vi.clearAllMocks();
  });

  it("rejects unauthenticated requests with 401", async () => {
    mockGetCurrentUser.mockResolvedValue(null);

    const res = await postLecture(
      new Request("http://localhost/api/lectures", {
        method: "POST",
        body: JSON.stringify({ sourceKind: "pasted_notes" }),
      })
    );
    expect(res.status).toBe(401);
  });

  it("fetches YouTube metadata when authenticated", async () => {
    mockGetCurrentUser.mockResolvedValue({ id: "user-1" });
    mockFetchMeta.mockResolvedValue({
      videoId: "dQw4w9WgXcQ",
      canonicalUrl: "https://www.youtube.com/watch?v=dQw4w9WgXcQ",
      title: "Sample Lecture",
      channelName: "MIT OCW",
      thumbnailUrl: "https://i.ytimg.com/vi/dQw4w9WgXcQ/hqdefault.jpg",
      durationSeconds: 300,
      captionNote: "Owner only",
    });

    const res = await postYoutubeMeta(
      new Request("http://localhost/api/lectures/youtube-metadata", {
        method: "POST",
        body: JSON.stringify({ youtubeUrl: "https://www.youtube.com/watch?v=dQw4w9WgXcQ" }),
      })
    );

    expect(res.status).toBe(200);
    const json = await res.json();
    expect(json.data.videoId).toBe("dQw4w9WgXcQ");
  });

  it("creates lecture and ingests pasted notes", async () => {
    mockGetCurrentUser.mockResolvedValue({ id: "user-1" });
    mockCreateLecture.mockResolvedValue({
      lecture: { id: "lec-1", title: "Algorithms", status: "draft" },
      metadataFetched: false,
    });
    mockIngestTranscript.mockResolvedValue({
      lectureId: "lec-1",
      status: "ready",
      segmentCount: 3,
      hasTimestamps: false,
    });

    const createRes = await postLecture(
      new Request("http://localhost/api/lectures", {
        method: "POST",
        body: JSON.stringify({ title: "Algorithms", sourceKind: "pasted_notes" }),
      })
    );
    expect(createRes.status).toBe(201);

    const txRes = await postTranscript(
      new Request("http://localhost/api/lectures/lec-1/transcript", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          sourceType: "pasted_notes",
          text: "Binary search halves the sorted search space on every comparison step.",
        }),
      }),
      { params: Promise.resolve({ id: "lec-1" }) }
    );
    expect(txRes.status).toBe(200);
    const txJson = await txRes.json();
    expect(txJson.data.status).toBe("ready");
  });

  it("rejects unsupported file extensions on multipart upload", async () => {
    mockGetCurrentUser.mockResolvedValue({ id: "user-1" });
    const form = new FormData();
    form.append("file", new File(["hello"], "malware.exe", { type: "application/octet-stream" }));

    const res = await postTranscript(
      new Request("http://localhost/api/lectures/lec-1/transcript", {
        method: "POST",
        body: form,
      }),
      { params: Promise.resolve({ id: "lec-1" }) }
    );
    expect(res.status).toBe(400);
  });
});
