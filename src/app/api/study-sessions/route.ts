import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth/session";
import { startStudySessionSchema } from "@/lib/validation/revision";
import {
  ActiveSessionConflictError,
  getActiveStudySession,
  startStudySession,
} from "@/services/analytics/analytics.service";

export async function GET() {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json(
      { error: { code: "UNAUTHORIZED", message: "Authentication required." } },
      { status: 401 }
    );
  }

  try {
    const activeSession = await getActiveStudySession(user.id);
    return NextResponse.json({ data: { activeSession } });
  } catch (error) {
    console.error("[api/study-sessions GET]", error);
    return NextResponse.json(
      { error: { code: "INTERNAL_ERROR", message: "Failed to load active study session." } },
      { status: 500 }
    );
  }
}

export async function POST(request: Request) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json(
      { error: { code: "UNAUTHORIZED", message: "Authentication required." } },
      { status: 401 }
    );
  }

  const body = await request.json().catch(() => null);
  const parsed = startStudySessionSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      {
        error: {
          code: "VALIDATION_ERROR",
          message: parsed.error.issues[0]?.message ?? "Invalid study session payload.",
          details: parsed.error.flatten(),
        },
      },
      { status: 400 }
    );
  }

  try {
    const session = await startStudySession(user.id, parsed.data);
    return NextResponse.json({ data: session }, { status: 201 });
  } catch (error) {
    if (error instanceof ActiveSessionConflictError) {
      return NextResponse.json(
        { error: { code: "ACTIVE_SESSION_EXISTS", message: error.message } },
        { status: 409 }
      );
    }

    console.error("[api/study-sessions POST]", error);
    return NextResponse.json(
      { error: { code: "INTERNAL_ERROR", message: "Failed to start study session." } },
      { status: 500 }
    );
  }
}
