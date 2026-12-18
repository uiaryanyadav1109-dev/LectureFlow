// @vitest-environment node
import { afterEach, describe, expect, it, vi } from "vitest";

const { mockGetCurrentUser, mockRunJob, mockGetGenerated, mockRetryJob } = vi.hoisted(() => ({
  mockGetCurrentUser: vi.fn(),
  mockRunJob: vi.fn(),
  mockGetGenerated: vi.fn(),
  mockRetryJob: vi.fn(),
}));

vi.mock("@/lib/auth/session", () => ({
  getCurrentUser: mockGetCurrentUser,
}));

vi.mock("@/services/ai/ai-orchestrator.service", async () => {
  class GenerationConflictError extends Error {}
  class LectureNotFoundError extends Error {}
  return {
    GenerationConflictError,
    LectureNotFoundError,
    runGenerationJob: mockRunJob,
    getGeneratedContentForLecture: mockGetGenerated,
    retryGenerationJob: mockRetryJob,
  };
});

import { POST as retryRoute } from "@/app/api/generations/[id]/retry/route";
import { POST as generateNotesRoute } from "@/app/api/lectures/[id]/generate/notes/route";
import { POST as generateSummaryRoute } from "@/app/api/lectures/[id]/generate/summary/route";
import { POST as generateTopicsRoute } from "@/app/api/lectures/[id]/generate/topics/route";
import { GET as getGeneratedRoute } from "@/app/api/lectures/[id]/generated/route";
import { GenerationConflictError } from "@/services/ai/ai-orchestrator.service";

describe("AI Generation API routes", () => {
  afterEach(() => {
    vi.clearAllMocks();
  });

  it("rejects unauthenticated generation requests with 401", async () => {
    mockGetCurrentUser.mockResolvedValue(null);

    const res = await generateSummaryRoute(
      new Request("http://localhost/api/lectures/lec-1/generate/summary", {
        method: "POST",
        body: JSON.stringify({ length: "short" }),
      }),
      { params: Promise.resolve({ id: "lec-1" }) }
    );
    expect(res.status).toBe(401);

    const getRes = await getGeneratedRoute(
      new Request("http://localhost/api/lectures/lec-1/generated"),
      { params: Promise.resolve({ id: "lec-1" }) }
    );
    expect(getRes.status).toBe(401);
  });

  it("validates summary length parameter", async () => {
    mockGetCurrentUser.mockResolvedValue({ id: "user-1" });

    const res = await generateSummaryRoute(
      new Request("http://localhost/api/lectures/lec-1/generate/summary", {
        method: "POST",
        body: JSON.stringify({ length: "invalid_size" }),
      }),
      { params: Promise.resolve({ id: "lec-1" }) }
    );
    expect(res.status).toBe(400);
  });

  it("returns 409 on duplicate concurrent generation job", async () => {
    mockGetCurrentUser.mockResolvedValue({ id: "user-1" });
    mockRunJob.mockRejectedValue(new GenerationConflictError("Already running"));

    const res = await generateNotesRoute(
      new Request("http://localhost/api/lectures/lec-1/generate/notes", { method: "POST" }),
      { params: Promise.resolve({ id: "lec-1" }) }
    );
    expect(res.status).toBe(409);
  });

  it("runs summary, notes, topics, generated fetch, and retry when authenticated", async () => {
    mockGetCurrentUser.mockResolvedValue({ id: "user-1" });
    mockRunJob.mockResolvedValue({
      jobId: "job-1",
      status: "completed",
      modelUsed: "gpt-4o-mini",
      personalizationUsed: true,
    });

    const sumRes = await generateSummaryRoute(
      new Request("http://localhost/api/lectures/lec-1/generate/summary", {
        method: "POST",
        body: JSON.stringify({ length: "detailed" }),
      }),
      { params: Promise.resolve({ id: "lec-1" }) }
    );
    expect(sumRes.status).toBe(200);

    const topRes = await generateTopicsRoute(
      new Request("http://localhost/api/lectures/lec-1/generate/topics", { method: "POST" }),
      { params: Promise.resolve({ id: "lec-1" }) }
    );
    expect(topRes.status).toBe(200);

    mockGetGenerated.mockResolvedValue({
      shortSummary: null,
      detailedSummary: { id: "sum-1" },
      notes: null,
      topics: [],
      jobs: [],
    });
    const genRes = await getGeneratedRoute(
      new Request("http://localhost/api/lectures/lec-1/generated"),
      { params: Promise.resolve({ id: "lec-1" }) }
    );
    expect(genRes.status).toBe(200);

    mockRetryJob.mockResolvedValue({ jobId: "job-2", status: "completed" });
    const retryRes = await retryRoute(
      new Request("http://localhost/api/generations/job-1/retry", { method: "POST" }),
      { params: Promise.resolve({ id: "job-1" }) }
    );
    expect(retryRes.status).toBe(200);
  });
});
