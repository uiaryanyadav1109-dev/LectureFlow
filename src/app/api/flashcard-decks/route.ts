import { NextResponse } from "next/server";
import { z } from "zod";
import { getCurrentUser } from "@/lib/auth/session";
import { createCustomDeck, listDecks } from "@/services/learning/flashcards.service";

const createDeckSchema = z.object({
  title: z.string().trim().min(2).max(140),
  description: z.string().trim().max(400).optional(),
  lectureId: z.string().uuid().optional(),
});

export async function GET(request: Request) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json(
      { error: { code: "UNAUTHORIZED", message: "Authentication required." } },
      { status: 401 }
    );
  }

  const { searchParams } = new URL(request.url);
  const decks = await listDecks(user.id, searchParams.get("q") ?? undefined);
  return NextResponse.json({ data: { decks } });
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
  const parsed = createDeckSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      {
        error: {
          code: "VALIDATION_ERROR",
          message: parsed.error.issues[0]?.message ?? "Invalid deck payload.",
        },
      },
      { status: 400 }
    );
  }

  const deck = await createCustomDeck({ userId: user.id, ...parsed.data });
  return NextResponse.json({ data: { deck } }, { status: 201 });
}
