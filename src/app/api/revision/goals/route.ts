import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth/session";
import { studyGoalSchema } from "@/lib/validation/revision";
import { listStudyGoals, upsertStudyGoal } from "@/services/revision/revision.service";

export async function GET() {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json(
      { error: { code: "UNAUTHORIZED", message: "Authentication required." } },
      { status: 401 }
    );
  }

  try {
    const goals = await listStudyGoals(user.id);
    return NextResponse.json({ data: goals });
  } catch (error) {
    console.error("[api/revision/goals GET]", error);
    return NextResponse.json(
      { error: { code: "INTERNAL_ERROR", message: "Failed to load study goals." } },
      { status: 500 }
    );
  }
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
  const parsed = studyGoalSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      {
        error: {
          code: "VALIDATION_ERROR",
          message: parsed.error.issues[0]?.message ?? "Invalid study goal payload.",
          details: parsed.error.flatten(),
        },
      },
      { status: 400 }
    );
  }

  try {
    const goal = await upsertStudyGoal(user.id, parsed.data);
    return NextResponse.json({ data: goal }, { status: 201 });
  } catch (error) {
    console.error("[api/revision/goals POST]", error);
    return NextResponse.json(
      { error: { code: "INTERNAL_ERROR", message: "Failed to save study goal." } },
      { status: 500 }
    );
  }
}
