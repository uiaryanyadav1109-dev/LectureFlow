import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth/session";
import { createLectureSchema } from "@/lib/validation/lecture";
import { createLecture, listUserLectures } from "@/services/lectures/lecture.service";

export async function GET() {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json(
      { error: { code: "UNAUTHORIZED", message: "Authentication required." } },
      { status: 401 }
    );
  }

  try {
    const lectures = await listUserLectures(user.id);
    return NextResponse.json({ data: { lectures } });
  } catch {
    return NextResponse.json(
      { error: { code: "DATABASE_ERROR", message: "Unable to load lectures." } },
      { status: 500 }
    );
  }
}

export async function POST(request: Request) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json(
      { error: { code: "UNAUTHORIZED", message: "Authentication required." } },
      { status: 401 }
    );
  }

  const body = await request.json().catch(() => null);
  const parsed = createLectureSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      {
        error: {
          code: "VALIDATION_ERROR",
          message: parsed.error.issues[0]?.message ?? "Invalid lecture payload.",
        },
      },
      { status: 400 }
    );
  }

  try {
    const result = await createLecture(user.id, parsed.data);
    return NextResponse.json({ data: result }, { status: 201 });
  } catch (err) {
    return NextResponse.json(
      {
        error: {
          code: "CREATE_LECTURE_FAILED",
          message: err instanceof Error ? err.message : "Unable to create lecture.",
        },
      },
      { status: 400 }
    );
  }
}
