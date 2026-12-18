import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth/session";
import { renameLectureSchema } from "@/lib/validation/lecture";
import {
  deleteLecture,
  getLectureDetail,
  renameLecture,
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
  const detail = await getLectureDetail(user.id, id);
  if (!detail) {
    return NextResponse.json(
      { error: { code: "NOT_FOUND", message: "Lecture not found." } },
      { status: 404 }
    );
  }

  return NextResponse.json({ data: detail });
}

export async function PATCH(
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

  const body = await request.json().catch(() => null);
  const parsed = renameLectureSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      {
        error: {
          code: "VALIDATION_ERROR",
          message: parsed.error.issues[0]?.message ?? "Invalid lecture title.",
        },
      },
      { status: 400 }
    );
  }

  const { id } = await params;
  const updated = await renameLecture(user.id, id, parsed.data.title);
  if (!updated) {
    return NextResponse.json(
      { error: { code: "NOT_FOUND", message: "Lecture not found." } },
      { status: 404 }
    );
  }

  return NextResponse.json({ data: { lecture: updated } });
}

export async function DELETE(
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
  const deleted = await deleteLecture(user.id, id);
  if (!deleted) {
    return NextResponse.json(
      { error: { code: "NOT_FOUND", message: "Lecture not found." } },
      { status: 404 }
    );
  }

  return NextResponse.json({ data: { deleted: true } });
}
