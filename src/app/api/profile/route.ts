import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { profileUpdateSchema } from "@/lib/validation/profile";

export async function GET() {
  try {
    const supabase = await createClient();
    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();

    if (authError || !user) {
      return NextResponse.json(
        { error: { code: "UNAUTHORIZED", message: "Authentication required." } },
        { status: 401 }
      );
    }

    const { data: profile, error } = await supabase
      .from("profiles")
      .select("id, email, full_name, avatar_url, created_at, updated_at")
      .eq("id", user.id)
      .maybeSingle();

    if (error) {
      return NextResponse.json(
        { error: { code: "DATABASE_ERROR", message: "Unable to load profile." } },
        { status: 500 }
      );
    }

    return NextResponse.json({ profile });
  } catch {
    return NextResponse.json(
      { error: { code: "SERVER_ERROR", message: "Unexpected error loading profile." } },
      { status: 500 }
    );
  }
}

export async function PATCH(request: Request) {
  try {
    const supabase = await createClient();
    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();

    if (authError || !user) {
      return NextResponse.json(
        { error: { code: "UNAUTHORIZED", message: "Authentication required." } },
        { status: 401 }
      );
    }

    const body = await request.json().catch(() => null);
    const parsed = profileUpdateSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        {
          error: {
            code: "VALIDATION_ERROR",
            message: parsed.error.issues[0]?.message ?? "Invalid profile input.",
          },
        },
        { status: 400 }
      );
    }

    const { fullName, avatarUrl } = parsed.data;
    const { data: profile, error } = await supabase
      .from("profiles")
      .upsert(
        {
          id: user.id,
          email: user.email ?? "",
          full_name: fullName,
          avatar_url: avatarUrl ? avatarUrl : null,
          geniffy_space_id: `lectureflow_user_${user.id}`,
        },
        { onConflict: "id" }
      )
      .select("id, email, full_name, avatar_url, created_at, updated_at")
      .single();

    if (error) {
      return NextResponse.json(
        { error: { code: "DATABASE_ERROR", message: "Unable to update profile." } },
        { status: 500 }
      );
    }

    return NextResponse.json({ profile });
  } catch {
    return NextResponse.json(
      { error: { code: "SERVER_ERROR", message: "Unexpected error updating profile." } },
      { status: 500 }
    );
  }
}
