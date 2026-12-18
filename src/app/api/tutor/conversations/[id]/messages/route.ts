import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth/session";
import { checkRateLimit } from "@/lib/security/rate-limit";
import { sendTutorMessageSchema } from "@/lib/tutor/tutor-schemas";
import { createTutorStreamResponse } from "@/services/tutor/tutor-response.service";
import { getConversationWithMessages } from "@/services/tutor/tutor.service";

export async function GET(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json(
      { error: { code: "UNAUTHORIZED", message: "Authentication required." } },
      { status: 401 }
    );
  }

  const { id } = await params;
  const data = await getConversationWithMessages(user.id, id);
  if (!data) {
    return NextResponse.json(
      { error: { code: "NOT_FOUND", message: "Conversation not found." } },
      { status: 404 }
    );
  }

  return NextResponse.json({ data: { messages: data.messages } });
}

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
      {
        error: {
          code: "RATE_LIMITED",
          message: `Too many messages. Retry in ${rl.retryAfterSeconds}s.`,
        },
      },
      { status: 429 }
    );
  }

  const body = await request.json().catch(() => null);
  const parsed = sendTutorMessageSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      {
        error: {
          code: "VALIDATION_ERROR",
          message: parsed.error.issues[0]?.message ?? "Invalid message payload.",
        },
      },
      { status: 400 }
    );
  }

  const { id } = await params;
  return createTutorStreamResponse({
    userId: user.id,
    conversationId: id,
    userMessage: parsed.data.content,
    programmingLanguage: parsed.data.programmingLanguage,
    topicFilter: parsed.data.topicFilter,
    signal: request.signal,
  });
}
