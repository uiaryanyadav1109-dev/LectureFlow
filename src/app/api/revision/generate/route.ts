import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth/session";
import { generateScheduleSchema } from "@/lib/validation/revision";
import { generateRevisionPlan } from "@/services/revision/revision.service";

export async function POST(request: Request) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json(
      { error: { code: "UNAUTHORIZED", message: "Authentication required." } },
      { status: 401 }
    );
  }

  const body = await request.json().catch(() => null);
  const parsed = generateScheduleSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      {
        error: {
          code: "VALIDATION_ERROR",
          message: parsed.error.issues[0]?.message ?? "Invalid schedule generation payload.",
          details: parsed.error.flatten(),
        },
      },
      { status: 400 }
    );
  }

  try {
    const result = await generateRevisionPlan(
      user.id,
      parsed.data.goalId,
      parsed.data.daysToSchedule
    );
    if (!result) {
      return NextResponse.json(
        { error: { code: "NOT_FOUND", message: "Study goal not found." } },
        { status: 404 }
      );
    }

    return NextResponse.json({ data: result }, { status: 201 });
  } catch (error) {
    console.error("[api/revision/generate POST]", error);
    return NextResponse.json(
      { error: { code: "INTERNAL_ERROR", message: "Failed to generate revision plan." } },
      { status: 500 }
    );
  }
}
