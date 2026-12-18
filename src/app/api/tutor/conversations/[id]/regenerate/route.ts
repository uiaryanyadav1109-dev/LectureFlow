import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth/session";
import { checkRateLimit } from "@/lib/security/rate-limit";
import { createTutorStreamResponse } from "@/services/tutor/tutor-response.service";
import { prepareRegenerateLastUserPrompt } from "@/services/tutor/tutor.service";

export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json(
      { error: { code: "UNAUTHORIZED", message: "Authentication required." } },
      { status: 401 }
    );
  }

  const rl = checkRateLimit({
    key: `tutor-msg:${user.id}`,
    limit: 25,
    windowMs: 5 * 60 * 1000,
  });
  if (!rl.allowed) {
    return NextResponse.json(
      { error: { code: "RATE_LIMITED", message: `Retry in ${rl.retryAfterSeconds}s.` } },
      { status: 429 }
    );
  }

  const { id } = await params;
  const lastPrompt = await prepareRegenerateLastUserPrompt(user.id, id);
  if (!lastPrompt) {
    return NextResponse.json(
      { error: { code: "NOT_FOUND", message: "No user message found to regenerate." } },
      { status: 404 }
    );
  }

  return createTutorStreamResponse({
    userId: user.id,
    conversationId: id,
    userMessage: lastPrompt,
    signal: request.signal,
    skipUserInsert: true,
  });
}
