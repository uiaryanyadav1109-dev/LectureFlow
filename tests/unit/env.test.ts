import { afterEach, describe, expect, it, vi } from "vitest";
import { getClientEnv } from "@/lib/env.client";
import { cn } from "@/lib/utils/cn";

describe("cn utility", () => {
  it("merges tailwind classes cleanly", () => {
    expect(cn("px-2 py-1", "px-4")).toBe("py-1 px-4");
  });
});

describe("getClientEnv", () => {
  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it("returns validated public Supabase env vars when valid", () => {
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", "https://example.supabase.co");
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY", "sb_publishable_test");

    const env = getClientEnv();
    expect(env.NEXT_PUBLIC_SUPABASE_URL).toBe("https://example.supabase.co");
    expect(env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY).toBe("sb_publishable_test");
  });

  it("throws a clear error when env vars are missing or invalid", () => {
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", "not-a-url");
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY", "");

    expect(() => getClientEnv()).toThrow(/Invalid client environment configuration/);
  });
});
