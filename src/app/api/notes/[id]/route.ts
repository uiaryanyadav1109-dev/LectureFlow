import { NextResponse } from "next/server";
import { z } from "zod";
import { getCurrentUser } from "@/lib/auth/session";
import { deleteNote, getNoteById, updateNote } from "@/services/learning/notes.service";

const updateNoteSchema = z.object({
  detailedSummary: z.string().min(1).max(20_000).optional(),
  personalNotes: z.string().max(20_000).optional(),
  topics: z.array(z.any()).optional(),
  bookmarkedTopics: z.array(z.number().int().nonnegative()).optional(),
  completedTopics: z.array(z.number().int().nonnegative()).optional(),
});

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
  const note = await getNoteById(user.id, id);
  if (!note) {
    return NextResponse.json(
      { error: { code: "NOT_FOUND", message: "Notes not found." } },
      { status: 404 }
    );
  }

  return NextResponse.json({ data: { note } });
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
  const parsed = updateNoteSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      {
        error: {
          code: "VALIDATION_ERROR",
          message: parsed.error.issues[0]?.message ?? "Invalid notes update.",
        },
      },
      { status: 400 }
    );
  }

  const { id } = await params;
  const updated = await updateNote(user.id, id, parsed.data);
  if (!updated) {
    return NextResponse.json(
      { error: { code: "NOT_FOUND", message: "Notes not found." } },
      { status: 404 }
    );
  }

  return NextResponse.json({ data: { note: updated } });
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
  const deleted = await deleteNote(user.id, id);
  if (!deleted) {
    return NextResponse.json(
      { error: { code: "NOT_FOUND", message: "Notes not found." } },
      { status: 404 }
    );
  }

  return NextResponse.json({ data: { deleted: true } });
}
