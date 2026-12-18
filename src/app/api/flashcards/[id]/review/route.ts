import { NextResponse } from "next/server";
import { z } from "zod";
import { getCurrentUser } from "@/lib/auth/session";
import { recordFlashcardReview } from "@/services/learning/flashcards.service";

const reviewSchema = z.object({
  rating: z.enum(["again", "hard", "good", "easy"]),
});

export async function POST(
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
  const parsed = reviewSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: { code: "VALIDATION_ERROR", message: "Invalid recall rating." } },
      { status: 400 }
    );
  }

  const { id } = await params;
  const card = await recordFlashcardReview(user.id, id, parsed.data.rating);
  if (!card) {
    return NextResponse.json(
      { error: { code: "NOT_FOUND", message: "Flashcard not found." } },
      { status: 404 }
    );
  }

  return NextResponse.json({ data: { card } });
}
