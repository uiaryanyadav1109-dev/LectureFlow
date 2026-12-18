import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth/session";
import { checkRateLimit } from "@/lib/security/rate-limit";
import type { TranscriptSourceType } from "@/lib/transcripts/types";
import {
  detectTranscriptType,
  MAX_TRANSCRIPT_BYTES,
  sanitizeFilename,
} from "@/lib/transcripts/validation";
import { pastedNotesSchema } from "@/lib/validation/lecture";
import {
  getLectureTranscript,
  ingestTranscriptForLecture,
} from "@/services/lectures/lecture.service";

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
  const transcript = await getLectureTranscript(user.id, id);
  if (!transcript) {
    return NextResponse.json(
      { error: { code: "NOT_FOUND", message: "Lecture not found." } },
      { status: 404 }
    );
  }

  return NextResponse.json({ data: transcript });
}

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
    key: `lecture-transcript:${user.id}`,
    limit: 15,
    windowMs: 10 * 60 * 1000,
  });
  if (!rl.allowed) {
    return NextResponse.json(
      {
        error: {
          code: "RATE_LIMITED",
          message: `Too many transcript submissions. Retry in ${rl.retryAfterSeconds}s.`,
        },
      },
      { status: 429 }
    );
  }

  const { id } = await params;
  const contentType = request.headers.get("content-type") ?? "";

  try {
    let sourceType: TranscriptSourceType;
    let rawText: string;
    let originalFilename: string | null = null;
    let mimeType = "text/plain";

    if (contentType.includes("multipart/form-data")) {
      const formData = await request.formData();
      const file = formData.get("file");

      if (!(file instanceof File)) {
        return NextResponse.json(
          { error: { code: "VALIDATION_ERROR", message: "Please attach a transcript file." } },
          { status: 400 }
        );
      }

      if (file.size > MAX_TRANSCRIPT_BYTES) {
        return NextResponse.json(
          {
            error: {
              code: "VALIDATION_ERROR",
              message: "File exceeds the 5 MB size limit.",
            },
          },
          { status: 400 }
        );
      }

      const detected = detectTranscriptType(file.name);
      if (!detected) {
        return NextResponse.json(
          {
            error: {
              code: "VALIDATION_ERROR",
              message: "Only .txt, .srt, and .vtt transcript files are supported.",
            },
          },
          { status: 400 }
        );
      }

      sourceType = detected;
      originalFilename = sanitizeFilename(file.name);
      mimeType = file.type || "text/plain";
      rawText = await file.text();
    } else {
      const body = await request.json().catch(() => null);
      const parsed = pastedNotesSchema.safeParse(body);
      if (!parsed.success) {
        return NextResponse.json(
          {
            error: {
              code: "VALIDATION_ERROR",
              message: parsed.error.issues[0]?.message ?? "Invalid notes payload.",
            },
          },
          { status: 400 }
        );
      }
      sourceType = "pasted_notes";
      rawText = parsed.data.text;
    }

    const result = await ingestTranscriptForLecture(user.id, id, {
      sourceType,
      rawText,
      originalFilename,
      mimeType,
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
          code: "TRANSCRIPT_PROCESSING_ERROR",
          message: err instanceof Error ? err.message : "Failed to process transcript.",
        },
      },
      { status: 400 }
    );
  }
}
