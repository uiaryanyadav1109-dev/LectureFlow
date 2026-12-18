import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth/session";
import { memorySearchSchema } from "@/lib/validation/memory";
import { searchUserMemories } from "@/services/memory/memory-management.service";

export async function POST(request: Request) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json(
      { error: { code: "UNAUTHORIZED", message: "Authentication required." } },
      { status: 401 }
    );
  }

  const body = await request.json().catch(() => null);
  const parsed = memorySearchSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      {
        error: {
          code: "VALIDATION_ERROR",
          message: parsed.error.issues[0]?.message ?? "Invalid search request.",
        },
      },
      { status: 400 }
    );
  }

  const result = await searchUserMemories(user.id, parsed.data);
  if (!result.connected) {
    return NextResponse.json(
      {
        error: {
          code: "MEMORY_UNAVAILABLE",
          message: result.error ?? "Memory service unavailable.",
        },
      },
      { status: 503 }
    );
  }

  return NextResponse.json({ data: { results: result.results } });
}
