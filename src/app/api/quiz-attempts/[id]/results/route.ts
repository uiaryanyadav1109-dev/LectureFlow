import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth/session";
import { getQuizAttemptResults } from "@/services/learning/quizzes.service";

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
  const results = await getQuizAttemptResults(user.id, id);
  if (!results) {
    return NextResponse.json(
      {
        error: {
          code: "NOT_FOUND",
          message: "Submitted quiz results not found.",
        },
      },
      { status: 404 }
    );
  }

  return NextResponse.json({ data: results });
}
