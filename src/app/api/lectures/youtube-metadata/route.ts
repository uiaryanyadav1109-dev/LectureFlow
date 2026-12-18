import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth/session";
import { youtubeMetadataSchema } from "@/lib/validation/lecture";
import { fetchYouTubeMetadata } from "@/lib/youtube/metadata";

export async function POST(request: Request) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json(
      { error: { code: "UNAUTHORIZED", message: "Authentication required." } },
      { status: 401 }
    );
  }

  const body = await request.json().catch(() => null);
  const parsed = youtubeMetadataSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      {
        error: {
          code: "VALIDATION_ERROR",
          message: parsed.error.issues[0]?.message ?? "Invalid YouTube URL.",
        },
      },
      { status: 400 }
    );
  }

  try {
    const metadata = await fetchYouTubeMetadata(parsed.data.youtubeUrl);
    return NextResponse.json({ data: metadata });
  } catch (err) {
    return NextResponse.json(
      {
        error: {
          code: "YOUTUBE_METADATA_ERROR",
          message: err instanceof Error ? err.message : "Unable to fetch video metadata.",
        },
      },
      { status: 400 }
    );
  }
}
