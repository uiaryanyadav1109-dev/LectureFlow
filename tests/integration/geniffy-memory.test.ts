// @vitest-environment node
import { afterEach, describe, expect, it, vi } from "vitest";

const {
  mockGetCurrentUser,
  mockSpaceList,
  mockSpaceSearch,
  mockSpaceDeleteMemory,
  mockForgetSpace,
} = vi.hoisted(() => ({
  mockGetCurrentUser: vi.fn(),
  mockSpaceList: vi.fn(),
  mockSpaceSearch: vi.fn(),
  mockSpaceDeleteMemory: vi.fn(),
  mockForgetSpace: vi.fn(),
}));

vi.mock("@/lib/auth/session", () => ({
  getCurrentUser: mockGetCurrentUser,
}));

vi.mock("@/lib/geniffy/client", () => ({
  isGeniffyConfigured: () => true,
  getGeniffyClient: () => ({
    forgetSpace: mockForgetSpace,
  }),
  getUserMemorySpace: (userId: string) => {
    void userId;
    return {
      memories: {
        list: mockSpaceList,
        delete: mockSpaceDeleteMemory,
      },
      search: mockSpaceSearch,
    };
  },
  mapGeniffyError: (err: unknown) => ({
    code: "GENIFFY_ERROR",
    status: 502,
    message: err instanceof Error ? err.message : "Geniffy error",
    retryable: false,
  }),
}));

vi.mock("@/lib/supabase/server", () => ({
  createClient: vi.fn(async () => ({
    from: () => ({
      select: () => ({
        eq: () => ({
          maybeSingle: async () => ({ data: null }),
          order: () => ({
            limit: async () => ({ data: [] }),
          }),
        }),
      }),
      update: () => ({
        eq: async () => ({ error: null }),
      }),
      insert: async () => ({ error: null }),
      upsert: async () => ({ error: null }),
    }),
  })),
}));

import { DELETE as deleteAllMemory, GET as getMemory } from "@/app/api/memory/route";
import { POST as forgetMemory } from "@/app/api/memory/forget/route";
import { POST as searchMemory } from "@/app/api/memory/search/route";

describe("Memory API Security & Geniffy Integration", () => {
  afterEach(() => {
    vi.clearAllMocks();
  });

  it("blocks unauthenticated requests with 401", async () => {
    mockGetCurrentUser.mockResolvedValue(null);

    const getRes = await getMemory();
    expect(getRes.status).toBe(401);

    const searchRes = await searchMemory(
      new Request("http://localhost/api/memory/search", {
        method: "POST",
        body: JSON.stringify({ query: "binary search" }),
      })
    );
    expect(searchRes.status).toBe(401);

    const forgetRes = await forgetMemory(
      new Request("http://localhost/api/memory/forget", {
        method: "POST",
        body: JSON.stringify({ memoryId: 42 }),
      })
    );
    expect(forgetRes.status).toBe(401);
  });

  it("lists memories scoped to authenticated user", async () => {
    mockGetCurrentUser.mockResolvedValue({ id: "user-abc" });
    mockSpaceList.mockResolvedValue({ total: 1, memories: [], counts: {}, next: null });

    const res = await getMemory();
    const json = await res.json();

    expect(res.status).toBe(200);
    expect(json.data.connected).toBe(true);
    expect(json.data.spaceId).toBe("lectureflow_user_user-abc");
  });

  it("forgets an individual memory by numeric ID", async () => {
    mockGetCurrentUser.mockResolvedValue({ id: "user-abc" });
    mockSpaceDeleteMemory.mockResolvedValue(undefined);

    const res = await forgetMemory(
      new Request("http://localhost/api/memory/forget", {
        method: "POST",
        body: JSON.stringify({ memoryId: 42 }),
      })
    );

    expect(res.status).toBe(200);
    expect(mockSpaceDeleteMemory).toHaveBeenCalledWith(42);
  });

  it("requires explicit FORGET_ALL confirmation and erases user space", async () => {
    mockGetCurrentUser.mockResolvedValue({ id: "user-abc" });
    mockForgetSpace.mockResolvedValue(undefined);

    const badRes = await deleteAllMemory(
      new Request("http://localhost/api/memory", {
        method: "DELETE",
        body: JSON.stringify({ confirm: "NO" }),
      })
    );
    expect(badRes.status).toBe(400);

    const okRes = await deleteAllMemory(
      new Request("http://localhost/api/memory", {
        method: "DELETE",
        body: JSON.stringify({ confirm: "FORGET_ALL" }),
      })
    );
    expect(okRes.status).toBe(200);
    expect(mockForgetSpace).toHaveBeenCalledWith("lectureflow_user_user-abc");
  });
});
