import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth/session";
import { listUserNotes } from "@/services/learning/notes.service";

export async function GET(request: Request) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json(
      { error: { code: "UNAUTHORIZED", message: "Authentication required." } },
      { status: 401 }
    );
  }

  const { searchParams } = new URL(request.url);
  const query = searchParams.get("q") ?? undefined;
  const notes = await listUserNotes(user.id, query);
  return NextResponse.json({ data: { notes } });
}
