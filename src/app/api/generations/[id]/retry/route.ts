import { NextResponse } from "next/server";
import { mapOpenAIError } from "@/lib/ai/client";
import { getCurrentUser } from "@/lib/auth/session";
import { checkRateLimit } from "@/lib/security/rate-limit";
import {
  GenerationConflictError,
  retryGenerationJob,
} from "@/services/ai/ai-orchestrator.service";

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

  const rl = checkRateLimit({
    key: `ai-generate:${user.id}`,
    limit: 8,
    windowMs: 10 * 60 * 1000,
  });
  if (!rl.allowed) {
    return NextResponse.json(
      {
        error: {
          code: "RATE_LIMITED",
          message: `Generation rate limit reached. Retry in ${rl.retryAfterSeconds}s.`,
        },
      },
      { status: 429 }
    );
  }

  const { id } = await params;
  try {
    const result = await retryGenerationJob(user.id, id);
    if (!result) {
      return NextResponse.json(
        { error: { code: "NOT_FOUND", message: "Generation job not found." } },
        { status: 404 }
      );
    }
    return NextResponse.json({ data: result });
  } catch (err) {
    if (err instanceof GenerationConflictError) {
      return NextResponse.json(
        { error: { code: "CONFLICT", message: err.message } },
        { status: 409 }
      );
    }
    const mapped = mapOpenAIError(err);
    return NextResponse.json(
      { error: { code: mapped.code, message: mapped.message } },
      { status: mapped.status }
    );
  }
}
