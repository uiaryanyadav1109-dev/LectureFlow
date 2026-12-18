import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth/session";
import { startQuizAttempt } from "@/services/learning/quizzes.service";

export async function POST(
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
  const attempt = await startQuizAttempt(user.id, id);
  if (!attempt) {
    return NextResponse.json(
      { error: { code: "NOT_FOUND", message: "Quiz not found." } },
      { status: 404 }
    );
  }

  return NextResponse.json({ data: { attempt } }, { status: 201 });
}
