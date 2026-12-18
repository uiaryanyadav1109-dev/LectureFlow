import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth/session";
import { memoryPreferencesUpdateSchema } from "@/lib/validation/memory";
import { syncPreferencesToMemory } from "@/services/memory/memory-write.service";

export async function POST(request: Request) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json(
      { error: { code: "UNAUTHORIZED", message: "Authentication required." } },
      { status: 401 }
    );
  }

  const body = await request.json().catch(() => null);
  const parsed = memoryPreferencesUpdateSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      {
        error: {
          code: "VALIDATION_ERROR",
          message: parsed.error.issues[0]?.message ?? "Invalid preference input.",
        },
      },
      { status: 400 }
    );
  }

  try {
    const result = await syncPreferencesToMemory(user.id, parsed.data);
    return NextResponse.json({ data: result });
  } catch (err) {
    return NextResponse.json(
      {
        error: {
          code: "PREFERENCES_UPDATE_FAILED",
          message: err instanceof Error ? err.message : "Unable to update preferences.",
        },
      },
      { status: 500 }
    );
  }
}
