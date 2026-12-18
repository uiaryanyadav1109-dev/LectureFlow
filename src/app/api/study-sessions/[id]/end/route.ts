import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth/session";
import { endStudySessionSchema } from "@/lib/validation/revision";
import { endStudySession } from "@/services/analytics/analytics.service";

export async function POST(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json(
      { error: { code: "UNAUTHORIZED", message: "Authentication required." } },
      { status: 401 }
    );
  }

  const { id } = await context.params;
  const body = await request.json().catch(() => ({}));
  const parsed = endStudySessionSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      {
        error: {
          code: "VALIDATION_ERROR",
          message: parsed.error.issues[0]?.message ?? "Invalid end session payload.",
          details: parsed.error.flatten(),
        },
      },
      { status: 400 }
    );
  }

  try {
    const session = await endStudySession(user.id, id, parsed.data);
    if (!session) {
      return NextResponse.json(
        { error: { code: "NOT_FOUND", message: "Active study session not found." } },
        { status: 404 }
      );
    }

    return NextResponse.json({ data: session });
  } catch (error) {
    console.error("[api/study-sessions/[id]/end POST]", error);
    return NextResponse.json(
      { error: { code: "INTERNAL_ERROR", message: "Failed to end study session." } },
      { status: 500 }
    );
  }
}
