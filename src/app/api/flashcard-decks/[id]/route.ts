import { NextResponse } from "next/server";
import { z } from "zod";
import { getCurrentUser } from "@/lib/auth/session";
import {
  deleteDeck,
  getDeckWithCards,
  updateDeck,
} from "@/services/learning/flashcards.service";

const updateDeckSchema = z.object({
  title: z.string().trim().min(2).max(140).optional(),
  description: z.string().trim().max(400).optional(),
});

export async function GET(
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
  const result = await getDeckWithCards(user.id, id);
  if (!result) {
    return NextResponse.json(
      { error: { code: "NOT_FOUND", message: "Deck not found." } },
      { status: 404 }
    );
  }

  return NextResponse.json({ data: result });
}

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
  const parsed = updateDeckSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: { code: "VALIDATION_ERROR", message: "Invalid deck update." } },
      { status: 400 }
    );
  }

  const { id } = await params;
  const deck = await updateDeck(user.id, id, parsed.data);
  if (!deck) {
    return NextResponse.json(
      { error: { code: "NOT_FOUND", message: "Deck not found." } },
      { status: 404 }
    );
  }

  return NextResponse.json({ data: { deck } });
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
  const deleted = await deleteDeck(user.id, id);
  if (!deleted) {
    return NextResponse.json(
      { error: { code: "NOT_FOUND", message: "Deck not found." } },
      { status: 404 }
    );
  }

  return NextResponse.json({ data: { deleted: true } });
}
