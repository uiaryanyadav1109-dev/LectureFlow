import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth/session";
import { updateConversationSchema } from "@/lib/tutor/tutor-schemas";
import {
  deleteConversation,
  getConversationWithMessages,
  updateConversation,
} from "@/services/tutor/tutor.service";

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

  return NextResponse.json({ data });
}

export async function PATCH(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json(
      { error: { code: "UNAUTHORIZED", message: "Authentication required." } },
      { status: 401 }
    );
  }

  const body = await request.json().catch(() => null);
  const parsed = updateConversationSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: { code: "VALIDATION_ERROR", message: "Invalid conversation update." } },
      { status: 400 }
    );
  }

  const { id } = await params;
  const updated = await updateConversation(user.id, id, parsed.data);
  if (!updated) {
    return NextResponse.json(
      { error: { code: "NOT_FOUND", message: "Conversation not found." } },
      { status: 404 }
    );
  }

  return NextResponse.json({ data: { conversation: updated } });
}

export async function DELETE(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json(
      { error: { code: "UNAUTHORIZED", message: "Authentication required." } },
      { status: 401 }
    );
  }

  const { id } = await params;
  const deleted = await deleteConversation(user.id, id);
  if (!deleted) {
    return NextResponse.json(
      { error: { code: "NOT_FOUND", message: "Conversation not found." } },
      { status: 404 }
    );
  }

  return NextResponse.json({ data: { deleted: true } });
}
