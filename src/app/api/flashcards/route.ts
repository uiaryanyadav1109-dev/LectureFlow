import { NextResponse } from "next/server";
import { z } from "zod";
import { getCurrentUser } from "@/lib/auth/session";
import { createFlashcard } from "@/services/learning/flashcards.service";

const createCardSchema = z.object({
  deckId: z.string().uuid(),
  front: z.string().trim().min(2).max(300),
  back: z.string().trim().min(1).max(600),
  hint: z.string().trim().max(200).nullable().optional(),
  topicTag: z.string().trim().min(1).max(100),
  cardType: z.enum(["qa", "definition", "concept", "comparison", "formula", "code"]).optional(),
  difficulty: z.enum(["easy", "medium", "hard"]).optional(),
});

export async function POST(request: Request) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json(
      { error: { code: "UNAUTHORIZED", message: "Authentication required." } },
      { status: 401 }
    );
  }

  const body = await request.json().catch(() => null);
  const parsed = createCardSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      {
        error: {
          code: "VALIDATION_ERROR",
          message: parsed.error.issues[0]?.message ?? "Invalid flashcard payload.",
        },
      },
      { status: 400 }
    );
  }

  const card = await createFlashcard({ userId: user.id, ...parsed.data });
  if (!card) {
    return NextResponse.json(
      { error: { code: "NOT_FOUND", message: "Deck not found." } },
      { status: 404 }
    );
  }

  return NextResponse.json({ data: { card } }, { status: 201 });
}
