import { NextResponse } from "next/server";
import { z } from "zod";
import { getCurrentUser } from "@/lib/auth/session";
import {
  AttemptAlreadySubmittedError,
  submitQuizAttempt,
} from "@/services/learning/quizzes.service";

const submitAttemptSchema = z.object({
  answers: z.array(
    z.object({
      questionId: z.string().uuid(),
      userAnswer: z.union([z.string(), z.array(z.string()), z.null()]),
    })
  ),
  flaggedQuestions: z.array(z.string().uuid()).optional(),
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
  const parsed = submitAttemptSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      {
        error: {
          code: "VALIDATION_ERROR",
          message: parsed.error.issues[0]?.message ?? "Invalid submission payload.",
        },
      },
      { status: 400 }
    );
  }

  const { id } = await params;
  try {
    const result = await submitQuizAttempt(user.id, id, parsed.data);
    if (!result) {
      return NextResponse.json(
        { error: { code: "NOT_FOUND", message: "Quiz attempt not found." } },
        { status: 404 }
      );
    }
    return NextResponse.json({ data: result });
  } catch (err) {
    if (err instanceof AttemptAlreadySubmittedError) {
      return NextResponse.json(
        { error: { code: "CONFLICT", message: err.message } },
        { status: 409 }
      );
    }
    return NextResponse.json(
      { error: { code: "SUBMISSION_FAILED", message: "Unable to evaluate quiz attempt." } },
      { status: 500 }
    );
  }
}
