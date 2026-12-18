// @vitest-environment node
import { afterEach, describe, expect, it, vi } from "vitest";

const {
  mockGetCurrentUser,
  mockCreateConv,
  mockGetConv,
  mockDeleteConv,
  mockStreamReply,
  mockSaveFeedback,
} = vi.hoisted(() => ({
  mockGetCurrentUser: vi.fn(),
  mockCreateConv: vi.fn(),
  mockGetConv: vi.fn(),
  mockDeleteConv: vi.fn(),
  mockStreamReply: vi.fn(),
  mockSaveFeedback: vi.fn(),
}));

vi.mock("@/lib/auth/session", () => ({
  getCurrentUser: mockGetCurrentUser,
}));

vi.mock("@/services/tutor/tutor.service", () => ({
  listConversations: vi.fn(async () => []),
  createConversation: mockCreateConv,
  getConversationWithMessages: mockGetConv,
  updateConversation: vi.fn(),
  deleteConversation: mockDeleteConv,
  prepareRegenerateLastUserPrompt: vi.fn(),
}));

vi.mock("@/services/tutor/tutor-response.service", () => ({
  createTutorStreamResponse: mockStreamReply,
}));

vi.mock("@/services/tutor/tutor-memory.service", () => ({
  saveExplicitTutorFeedback: mockSaveFeedback,
}));

import { POST as feedbackRoute } from "@/app/api/tutor/conversations/[id]/feedback/route";
import { POST as postMessageRoute } from "@/app/api/tutor/conversations/[id]/messages/route";
import { DELETE as deleteConvRoute } from "@/app/api/tutor/conversations/[id]/route";
import { POST as createConvRoute } from "@/app/api/tutor/conversations/route";

describe("AI Tutor API Security & Streaming", () => {
  afterEach(() => {
    vi.clearAllMocks();
  });

  it("blocks unauthenticated requests with 401", async () => {
    mockGetCurrentUser.mockResolvedValue(null);

    const res = await createConvRoute(
      new Request("http://localhost/api/tutor/conversations", {
        method: "POST",
        body: JSON.stringify({ teachingMode: "standard" }),
      })
    );
    expect(res.status).toBe(401);

    const msgRes = await postMessageRoute(
      new Request("http://localhost/api/tutor/conversations/c1/messages", {
        method: "POST",
        body: JSON.stringify({ content: "Hello" }),
      }),
      { params: Promise.resolve({ id: "c1" }) }
    );
    expect(msgRes.status).toBe(401);
  });

  it("enforces message length limits and streams SSE response when authenticated", async () => {
    mockGetCurrentUser.mockResolvedValue({ id: "user-1" });

    const tooLongRes = await postMessageRoute(
      new Request("http://localhost/api/tutor/conversations/c1/messages", {
        method: "POST",
        body: JSON.stringify({ content: "a".repeat(2500) }),
      }),
      { params: Promise.resolve({ id: "c1" }) }
    );
    expect(tooLongRes.status).toBe(400);

    mockStreamReply.mockResolvedValue(
      new Response('data: {"type":"delta","text":"Hi"}\n\n', {
        status: 200,
        headers: { "Content-Type": "text/event-stream" },
      })
    );
    const okRes = await postMessageRoute(
      new Request("http://localhost/api/tutor/conversations/c1/messages", {
        method: "POST",
        body: JSON.stringify({ content: "Explain binary search" }),
      }),
      { params: Promise.resolve({ id: "c1" }) }
    );
    expect(okRes.status).toBe(200);
    expect(okRes.headers.get("Content-Type")).toContain("text/event-stream");
  });

  it("saves explicit memory feedback and deletes conversations safely", async () => {
    mockGetCurrentUser.mockResolvedValue({ id: "user-1" });
    mockGetConv.mockResolvedValue({ conversation: { id: "c1" }, messages: [] });
    mockSaveFeedback.mockResolvedValue({ saved: true, sourceId: "src-1" });

    const fbRes = await feedbackRoute(
      new Request("http://localhost/api/tutor/conversations/c1/feedback", {
        method: "POST",
        body: JSON.stringify({ kind: "goal", statement: "Master graph algorithms" }),
      }),
      { params: Promise.resolve({ id: "c1" }) }
    );
    expect(fbRes.status).toBe(200);

    mockDeleteConv.mockResolvedValue(false);
    const notOwnedRes = await deleteConvRoute(
      new Request("http://localhost/api/tutor/conversations/other", { method: "DELETE" }),
      { params: Promise.resolve({ id: "other" }) }
    );
    expect(notOwnedRes.status).toBe(404);
  });
});
