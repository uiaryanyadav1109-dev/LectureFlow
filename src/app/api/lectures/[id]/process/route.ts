import { NextResponse } from "next/server";
import { z } from "zod";
import { getCurrentUser } from "@/lib/auth/session";
import { checkRateLimit } from "@/lib/security/rate-limit";
import { ingestTranscriptForLecture } from "@/services/lectures/lecture.service";

const processSchema = z.object({
  sourceType: z.enum(["srt", "vtt", "txt", "pasted_notes"]),
  text: z.string().min(50, "Transcript text must be at least 50 characters").max(250_000),
  originalFilename: z.string().max(120).optional(),
  storagePath: z.string().max(300).optional(),
});

export async function POST(
  request: Request,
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
    key: `lecture-process:${user.id}`,
    limit: 15,
    windowMs: 10 * 60 * 1000,
  });
  if (!rl.allowed) {
    return NextResponse.json(
      {
        error: {
          code: "RATE_LIMITED",
          message: `Too many requests. Retry in ${rl.retryAfterSeconds}s.`,
        },
      },
      { status: 429 }
    );
  }

  const body = await request.json().catch(() => null);
  const parsed = processSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      {
        error: {
          code: "VALIDATION_ERROR",
          message: parsed.error.issues[0]?.message ?? "Invalid process request.",
        },
      },
      { status: 400 }
    );
  }

  const { id } = await params;

  try {
    const result = await ingestTranscriptForLecture(user.id, id, {
      sourceType: parsed.data.sourceType,
      rawText: parsed.data.text,
      originalFilename: parsed.data.originalFilename ?? null,
      storagePath: parsed.data.storagePath ?? null,
    });

    if (!result) {
      return NextResponse.json(
        { error: { code: "NOT_FOUND", message: "Lecture not found." } },
        { status: 404 }
      );
    }

    return NextResponse.json({ data: result });
  } catch (err) {
    return NextResponse.json(
      {
        error: {
          code: "PROCESSING_FAILED",
          message: err instanceof Error ? err.message : "Failed to process transcript.",
        },
      },
      { status: 400 }
    );
  }
}
