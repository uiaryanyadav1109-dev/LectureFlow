import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth/session";
import { forgetAllConfirmSchema } from "@/lib/validation/memory";
import {
  forgetAllUserMemory,
  getMemoryOverview,
} from "@/services/memory/memory-management.service";

export async function GET() {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json(
      { error: { code: "UNAUTHORIZED", message: "Authentication required." } },
      { status: 401 }
    );
  }

  const overview = await getMemoryOverview(user.id);
  return NextResponse.json({ data: overview });
}

export async function DELETE(request: Request) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json(
      { error: { code: "UNAUTHORIZED", message: "Authentication required." } },
      { status: 401 }
    );
  }

  const body = await request.json().catch(() => null);
  const parsed = forgetAllConfirmSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      {
        error: {
          code: "VALIDATION_ERROR",
          message: 'Confirmation required: pass { "confirm": "FORGET_ALL" }.',
        },
      },
      { status: 400 }
    );
  }

  const result = await forgetAllUserMemory(user.id);
  if (!result.purged) {
    return NextResponse.json(
      {
        error: {
          code: "PARTIAL_OR_FAILED_ERASURE",
          message:
            result.partialFailure ??
            "Unable to confirm full memory erasure from Geniffy. Please retry.",
        },
      },
      { status: 502 }
    );
  }

  return NextResponse.json({ data: { purged: true } });
}
