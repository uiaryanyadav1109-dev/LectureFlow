import { NextResponse } from "next/server";
import { z } from "zod";
import { mapOpenAIError } from "@/lib/ai/client";
import { getCurrentUser } from "@/lib/auth/session";
import { checkRateLimit } from "@/lib/security/rate-limit";
import { generateFlashcardsForLecture } from "@/services/ai/flashcard-generation.service";

const genFlashcardsSchema = z.object({
  cardCount: z.number().int().min(3).max(25).optional(),
  difficulty: z.enum(["easy", "medium", "hard", "mixed"]).optional(),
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

  const rl = checkRateLimit({
    key: `ai-flashcards:${user.id}`,
    limit: 8,
    windowMs: 10 * 60 * 1000,
  });
  if (!rl.allowed) {
    return NextResponse.json(
      { error: { code: "RATE_LIMITED", message: `Retry in ${rl.retryAfterSeconds}s.` } },
      { status: 429 }
    );
  }

  const body = await request.json().catch(() => ({}));
  const parsed = genFlashcardsSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: { code: "VALIDATION_ERROR", message: "Invalid flashcard generation options." } },
      { status: 400 }
    );
  }

  const { id } = await params;
  try {
    const result = await generateFlashcardsForLecture({
      userId: user.id,
      lectureId: id,
      ...parsed.data,
    });
    if (!result) {
      return NextResponse.json(
        { error: { code: "NOT_FOUND", message: "Lecture not found." } },
        { status: 404 }
      );
    }
    return NextResponse.json({ data: result });
  } catch (err) {
    const mapped = mapOpenAIError(err);
    return NextResponse.json(
      { error: { code: mapped.code, message: mapped.message } },
      { status: mapped.status }
    );
  }
}
