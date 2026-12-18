// @vitest-environment node
import { afterEach, describe, expect, it, vi } from "vitest";

const {
  mockGetCurrentUser,
  mockCreateLecture,
  mockIngestTranscript,
  mockUploadSourceFile,
  mockRenameLecture,
  mockDeleteLecture,
  mockGetTranscript,
  mockFetchMeta,
} = vi.hoisted(() => ({
  mockGetCurrentUser: vi.fn(),
  mockCreateLecture: vi.fn(),
  mockIngestTranscript: vi.fn(),
  mockUploadSourceFile: vi.fn(),
  mockRenameLecture: vi.fn(),
  mockDeleteLecture: vi.fn(),
  mockGetTranscript: vi.fn(),
  mockFetchMeta: vi.fn(),
}));

vi.mock("@/lib/auth/session", () => ({
  getCurrentUser: mockGetCurrentUser,
}));

vi.mock("@/services/lectures/lecture.service", () => ({
  listUserLectures: vi.fn(async () => []),
  createLecture: mockCreateLecture,
  ingestTranscriptForLecture: mockIngestTranscript,
  uploadLectureSourceFile: mockUploadSourceFile,
  renameLecture: mockRenameLecture,
  deleteLecture: mockDeleteLecture,
  getLectureTranscript: mockGetTranscript,
  getLectureDetail: vi.fn(),
}));

vi.mock("@/lib/youtube/metadata", () => ({
  fetchYouTubeMetadata: mockFetchMeta,
}));

import { POST as postLecture } from "@/app/api/lectures/route";
import {
  DELETE as deleteLectureRoute,
  PATCH as patchLectureRoute,
} from "@/app/api/lectures/[id]/route";
import { POST as processRoute } from "@/app/api/lectures/[id]/process/route";
import {
  GET as getTranscriptRoute,
  POST as postTranscript,
} from "@/app/api/lectures/[id]/transcript/route";
import { POST as uploadRoute } from "@/app/api/lectures/[id]/upload/route";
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

    const patchRes = await patchLectureRoute(
      new Request("http://localhost/api/lectures/lec-1", {
        method: "PATCH",
        body: JSON.stringify({ title: "New Title" }),
      }),
      { params: Promise.resolve({ id: "lec-1" }) }
    );
    expect(patchRes.status).toBe(401);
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

  it("supports upload, process, rename, transcript GET, and delete", async () => {
    mockGetCurrentUser.mockResolvedValue({ id: "user-1" });

    mockUploadSourceFile.mockResolvedValue({
      sourceId: "src-1",
      sourceType: "srt",
      originalFilename: "lecture.srt",
      storagePath: "user-1/lec-1/lecture.srt",
      contentHash: "abc123",
    });
    const form = new FormData();
    form.append(
      "file",
      new File(
        ["1\n00:00:01,000 --> 00:00:05,000\nWelcome to binary search trees in depth."],
        "../../lecture.srt",
        { type: "application/x-subrip" }
      )
    );
    const uploadRes = await uploadRoute(
      new Request("http://localhost/api/lectures/lec-1/upload", { method: "POST", body: form }),
      { params: Promise.resolve({ id: "lec-1" }) }
    );
    expect(uploadRes.status).toBe(200);

    mockIngestTranscript.mockResolvedValue({
      lectureId: "lec-1",
      status: "completed",
      segmentCount: 1,
      hasTimestamps: true,
    });
    const procRes = await processRoute(
      new Request("http://localhost/api/lectures/lec-1/process", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          sourceType: "pasted_notes",
          text: "Binary search halves the sorted search space on every comparison step.",
        }),
      }),
      { params: Promise.resolve({ id: "lec-1" }) }
    );
    expect(procRes.status).toBe(200);

    mockRenameLecture.mockResolvedValue({ id: "lec-1", title: "Renamed Lecture" });
    const renameRes = await patchLectureRoute(
      new Request("http://localhost/api/lectures/lec-1", {
        method: "PATCH",
        body: JSON.stringify({ title: "Renamed Lecture" }),
      }),
      { params: Promise.resolve({ id: "lec-1" }) }
    );
    expect(renameRes.status).toBe(200);

    mockGetTranscript.mockResolvedValue({ lectureId: "lec-1", status: "completed", segments: [] });
    const getTxRes = await getTranscriptRoute(
      new Request("http://localhost/api/lectures/lec-1/transcript"),
      { params: Promise.resolve({ id: "lec-1" }) }
    );
    expect(getTxRes.status).toBe(200);

    mockDeleteLecture.mockResolvedValue(true);
    const delRes = await deleteLectureRoute(
      new Request("http://localhost/api/lectures/lec-1", { method: "DELETE" }),
      { params: Promise.resolve({ id: "lec-1" }) }
    );
    expect(delRes.status).toBe(200);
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
