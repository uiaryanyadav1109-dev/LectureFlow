import { NextResponse } from "next/server";
import { z } from "zod";
import { getCurrentUser } from "@/lib/auth/session";
import { deleteFlashcard, updateFlashcard } from "@/services/learning/flashcards.service";

const updateCardSchema = z.object({
  front: z.string().trim().min(2).max(300).optional(),
  back: z.string().trim().min(1).max(600).optional(),
  hint: z.string().trim().max(200).nullable().optional(),
  topicTag: z.string().trim().min(1).max(100).optional(),
  difficulty: z.enum(["easy", "medium", "hard"]).optional(),
  deckId: z.string().uuid().optional(),
});

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json(
      { error: { code: "UNAUTHORIZED", message: "Authentication required." } },
      { status: 401 }
    );
  }

  const body = await request.json().catch(() => null);
  const parsed = updateCardSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: { code: "VALIDATION_ERROR", message: "Invalid flashcard update." } },
      { status: 400 }
    );
  }

  const { id } = await params;
  const card = await updateFlashcard(user.id, id, parsed.data);
  if (!card) {
    return NextResponse.json(
      { error: { code: "NOT_FOUND", message: "Flashcard not found." } },
      { status: 404 }
    );
  }

  return NextResponse.json({ data: { card } });
}

export async function DELETE(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json(
      { error: { code: "UNAUTHORIZED", message: "Authentication required." } },
      { status: 401 }
    );
  }

  const { id } = await params;
  const deleted = await deleteFlashcard(user.id, id);
  if (!deleted) {
    return NextResponse.json(
      { error: { code: "NOT_FOUND", message: "Flashcard not found." } },
      { status: 404 }
    );
  }

  return NextResponse.json({ data: { deleted: true } });
}
