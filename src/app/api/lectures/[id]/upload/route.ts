import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth/session";
import { checkRateLimit } from "@/lib/security/rate-limit";
import { uploadLectureSourceFile } from "@/services/lectures/lecture.service";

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
    key: `lecture-upload:${user.id}`,
    limit: 15,
    windowMs: 10 * 60 * 1000,
  });
  if (!rl.allowed) {
    return NextResponse.json(
      {
        error: {
          code: "RATE_LIMITED",
          message: `Too many uploads. Retry in ${rl.retryAfterSeconds}s.`,
        },
      },
      { status: 429 }
    );
  }

  const { id } = await params;
  const formData = await request.formData().catch(() => null);
  const file = formData?.get("file");

  if (!(file instanceof File)) {
    return NextResponse.json(
      { error: { code: "VALIDATION_ERROR", message: "Please attach a transcript file." } },
      { status: 400 }
    );
  }

  try {
    const uploaded = await uploadLectureSourceFile(user.id, id, file);
    if (!uploaded) {
      return NextResponse.json(
        { error: { code: "NOT_FOUND", message: "Lecture not found." } },
        { status: 404 }
      );
    }

    return NextResponse.json({
      data: {
        sourceId: uploaded.sourceId,
        sourceType: uploaded.sourceType,
        originalFilename: uploaded.originalFilename,
        storagePath: uploaded.storagePath,
        contentHash: uploaded.contentHash,
      },
    });
  } catch (err) {
    return NextResponse.json(
      {
        error: {
          code: "UPLOAD_FAILED",
          message: err instanceof Error ? err.message : "Unable to upload file.",
        },
      },
      { status: 400 }
    );
  }
}
