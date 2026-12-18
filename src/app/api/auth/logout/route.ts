import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

export async function POST() {
  try {
    const supabase = await createClient();
    const { error } = await supabase.auth.signOut();

    if (error) {
      return NextResponse.json(
        { error: { code: "LOGOUT_FAILED", message: "Unable to sign out right now." } },
        { status: 500 }
      );
    }

    return NextResponse.json({ success: true });
  } catch {
    return NextResponse.json(
      { error: { code: "SERVER_ERROR", message: "Unexpected error during logout." } },
      { status: 500 }
    );
  }
}
