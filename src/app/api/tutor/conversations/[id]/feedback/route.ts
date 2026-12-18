import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth/session";
import { tutorFeedbackSchema } from "@/lib/tutor/tutor-schemas";
import { saveExplicitTutorFeedback } from "@/services/tutor/tutor-memory.service";
import { getConversationWithMessages } from "@/services/tutor/tutor.service";

export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json(
      { error: { code: "UNAUTHORIZED", message: "Authentication required." } },
      { status: 401 }
    );
  }

  const { id } = await params;
  const conv = await getConversationWithMessages(user.id, id);
  if (!conv) {
    return NextResponse.json(
      { error: { code: "NOT_FOUND", message: "Conversation not found." } },
      { status: 404 }
    );
  }

  const body = await request.json().catch(() => null);
  const parsed = tutorFeedbackSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      {
        error: {
          code: "VALIDATION_ERROR",
          message: parsed.error.issues[0]?.message ?? "Invalid feedback payload.",
        },
      },
      { status: 400 }
    );
  }

  const res = await saveExplicitTutorFeedback(user.id, parsed.data);
  if (!res.saved) {
    return NextResponse.json(
      { error: { code: "MEMORY_SAVE_FAILED", message: res.error ?? "Unable to save memory." } },
      { status: 502 }
    );
  }

  return NextResponse.json({ data: { saved: true, sourceId: res.sourceId } });
}
