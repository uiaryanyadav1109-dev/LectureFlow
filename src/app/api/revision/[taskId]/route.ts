import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth/session";
import { updateRevisionTaskSchema } from "@/lib/validation/revision";
import { updateRevisionTask } from "@/services/revision/revision.service";

export async function PATCH(
  request: Request,
  context: { params: Promise<{ taskId: string }> }
) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json(
      { error: { code: "UNAUTHORIZED", message: "Authentication required." } },
      { status: 401 }
    );
  }

  const { taskId } = await context.params;
  const body = await request.json().catch(() => null);
  const parsed = updateRevisionTaskSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      {
        error: {
          code: "VALIDATION_ERROR",
          message: parsed.error.issues[0]?.message ?? "Invalid task update payload.",
          details: parsed.error.flatten(),
        },
      },
      { status: 400 }
    );
  }

  try {
    const updated = await updateRevisionTask(user.id, taskId, parsed.data);
    if (!updated) {
      return NextResponse.json(
        { error: { code: "NOT_FOUND", message: "Revision task not found." } },
        { status: 404 }
      );
    }

    return NextResponse.json({ data: updated });
  } catch (error) {
    console.error("[api/revision/[taskId] PATCH]", error);
    return NextResponse.json(
      { error: { code: "INTERNAL_ERROR", message: "Failed to update revision task." } },
      { status: 500 }
    );
  }
}
