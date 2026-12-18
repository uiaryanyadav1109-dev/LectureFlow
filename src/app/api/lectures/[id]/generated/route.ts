import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth/session";
import { getGeneratedContentForLecture } from "@/services/ai/ai-orchestrator.service";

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
  const generated = await getGeneratedContentForLecture(user.id, id);
  if (!generated) {
    return NextResponse.json(
      { error: { code: "NOT_FOUND", message: "Lecture not found." } },
      { status: 404 }
    );
  }

  return NextResponse.json({ data: generated });
}
