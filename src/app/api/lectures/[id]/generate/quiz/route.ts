import { NextResponse } from "next/server";
import { z } from "zod";
import { mapOpenAIError } from "@/lib/ai/client";
import { getCurrentUser } from "@/lib/auth/session";
import { checkRateLimit } from "@/lib/security/rate-limit";
import { generateQuizForLecture } from "@/services/ai/quiz-generation.service";

const genQuizSchema = z.object({
  questionCount: z.number().int().min(3).max(20).optional(),
  difficulty: z.enum(["easy", "medium", "hard", "mixed"]).optional(),
  questionTypes: z
    .array(z.enum(["mcq", "multi_select", "true_false", "short_answer", "conceptual"]))
    .optional(),
  topicsFilter: z.array(z.string()).optional(),
  timeLimitSeconds: z.number().int().min(60).max(3600).nullable().optional(),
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
    key: `ai-quiz:${user.id}`,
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
  const parsed = genQuizSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: { code: "VALIDATION_ERROR", message: "Invalid quiz configuration." } },
      { status: 400 }
    );
  }

  const { id } = await params;
  try {
    const result = await generateQuizForLecture({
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
