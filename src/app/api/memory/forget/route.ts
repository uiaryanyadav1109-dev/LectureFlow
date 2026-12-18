import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth/session";
import { memoryForgetItemSchema } from "@/lib/validation/memory";
import { forgetMemoryItem } from "@/services/memory/memory-management.service";

export async function POST(request: Request) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json(
      { error: { code: "UNAUTHORIZED", message: "Authentication required." } },
      { status: 401 }
    );
  }

  const body = await request.json().catch(() => null);
  const parsed = memoryForgetItemSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      {
        error: {
          code: "VALIDATION_ERROR",
          message: parsed.error.issues[0]?.message ?? "Invalid forget request.",
        },
      },
      { status: 400 }
    );
  }

  const result = await forgetMemoryItem(user.id, parsed.data);
  if (!result.deleted) {
    return NextResponse.json(
      {
        error: {
          code: "FORGET_FAILED",
          message: result.error ?? "Unable to delete memory item.",
        },
      },
      { status: 502 }
    );
  }

  return NextResponse.json({ data: { deleted: true } });
}
