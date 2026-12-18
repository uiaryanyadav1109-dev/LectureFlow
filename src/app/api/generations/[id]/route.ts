import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth/session";
import { fetchGenerationJob } from "@/services/ai/generation-storage.service";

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
  const job = await fetchGenerationJob(user.id, id);
  if (!job) {
    return NextResponse.json(
      { error: { code: "NOT_FOUND", message: "Generation job not found." } },
      { status: 404 }
    );
  }

  return NextResponse.json({ data: { job } });
}
