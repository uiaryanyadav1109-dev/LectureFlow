import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth/session";
import { getRevisionPlanView } from "@/services/revision/revision.service";

export async function GET() {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json(
      { error: { code: "UNAUTHORIZED", message: "Authentication required." } },
      { status: 401 }
    );
  }

  try {
    const plan = await getRevisionPlanView(user.id);
    return NextResponse.json({ data: plan });
  } catch (error) {
    console.error("[api/revision GET]", error);
    return NextResponse.json(
      { error: { code: "INTERNAL_ERROR", message: "Failed to load revision plan." } },
      { status: 500 }
    );
  }
}
