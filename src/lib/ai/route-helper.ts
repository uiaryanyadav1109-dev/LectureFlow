import "server-only";
import { NextResponse } from "next/server";
import { mapOpenAIError } from "@/lib/ai/client";
import { getCurrentUser } from "@/lib/auth/session";
import { checkRateLimit } from "@/lib/security/rate-limit";
import {
  GenerationConflictError,
  LectureNotFoundError,
  runGenerationJob,
} from "@/services/ai/ai-orchestrator.service";
import type { GenerationType } from "@/services/ai/generation-storage.service";

export async function handleGenerationRequest(params: {
  lectureId: string;
  generationType: GenerationType;
}) {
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

  try {
    const result = await runGenerationJob({
      userId: user.id,
      lectureId: params.lectureId,
      generationType: params.generationType,
    });
    return NextResponse.json({ data: result });
  } catch (err) {
    if (err instanceof LectureNotFoundError) {
      return NextResponse.json(
        { error: { code: "NOT_FOUND", message: err.message } },
        { status: 404 }
      );
    }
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
