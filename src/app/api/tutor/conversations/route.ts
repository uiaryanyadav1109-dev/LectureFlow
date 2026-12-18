import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth/session";
import { createConversationSchema } from "@/lib/tutor/tutor-schemas";
import { createConversation, listConversations } from "@/services/tutor/tutor.service";

export async function GET(request: Request) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json(
      { error: { code: "UNAUTHORIZED", message: "Authentication required." } },
      { status: 401 }
    );
  }

  const { searchParams } = new URL(request.url);
  const conversations = await listConversations(user.id, searchParams.get("q") ?? undefined);
  return NextResponse.json({ data: { conversations } });
}

export async function POST(request: Request) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json(
      { error: { code: "UNAUTHORIZED", message: "Authentication required." } },
      { status: 401 }
    );
  }

  const body = await request.json().catch(() => ({}));
  const parsed = createConversationSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      {
        error: {
          code: "VALIDATION_ERROR",
          message: parsed.error.issues[0]?.message ?? "Invalid conversation payload.",
        },
      },
      { status: 400 }
    );
  }

  const conversation = await createConversation({
    userId: user.id,
    ...parsed.data,
  });

  if (!conversation) {
    return NextResponse.json(
      { error: { code: "NOT_FOUND", message: "Referenced lecture not found." } },
      { status: 404 }
    );
  }

  return NextResponse.json({ data: { conversation } }, { status: 201 });
}
