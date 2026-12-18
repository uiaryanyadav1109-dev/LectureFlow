import { createClient } from "@supabase/supabase-js";
import { afterAll, beforeAll, describe, expect, it } from "vitest";

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const publishableKey = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

const hasLiveSupabase = Boolean(supabaseUrl && publishableKey && serviceRoleKey);

describe.skipIf(!hasLiveSupabase)("Supabase Auth & RLS Isolation (Live)", () => {
  const admin = hasLiveSupabase
    ? createClient(supabaseUrl!, serviceRoleKey!, {
        auth: { autoRefreshToken: false, persistSession: false },
      })
    : null;

  let userAId = "";
  let userBId = "";
  const password = "TestPassword123!";
  const emailA = `rls-a-${Date.now()}@example.com`;
  const emailB = `rls-b-${Date.now()}@example.com`;

  beforeAll(async () => {
    if (!admin) return;
    const { data: a } = await admin.auth.admin.createUser({
      email: emailA,
      password,
      email_confirm: true,
      user_metadata: { full_name: "User A" },
    });
    const { data: b } = await admin.auth.admin.createUser({
      email: emailB,
      password,
      email_confirm: true,
      user_metadata: { full_name: "User B" },
    });
    userAId = a.user?.id ?? "";
    userBId = b.user?.id ?? "";
  });

  afterAll(async () => {
    if (!admin) return;
    if (userAId) await admin.auth.admin.deleteUser(userAId);
    if (userBId) await admin.auth.admin.deleteUser(userBId);
  });

  it("enforces profile creation and blocks cross-user lecture/segment access", async () => {
    const clientA = createClient(supabaseUrl!, publishableKey!);
    const clientB = createClient(supabaseUrl!, publishableKey!);

    await clientA.auth.signInWithPassword({ email: emailA, password });
    await clientB.auth.signInWithPassword({ email: emailB, password });

    // 1. Profile auto-created for User A
    const { data: profileA } = await clientA
      .from("profiles")
      .select("*")
      .eq("id", userAId)
      .single();
    expect(profileA?.email).toBe(emailA);

    // 2. User A inserts a lecture
    const { data: lectureA, error: insertErr } = await clientA
      .from("lectures")
      .insert({ user_id: userAId, title: "Private Lecture", source_kind: "pasted_notes" })
      .select()
      .single();
    expect(insertErr).toBeNull();
    expect(lectureA?.id).toBeTruthy();

    // 3. User B cannot read or delete User A's lecture
    const { data: bRead } = await clientB.from("lectures").select("*").eq("id", lectureA!.id);
    expect(bRead).toEqual([]);

    const { error: bInsertForeign } = await clientB.from("transcript_segments").insert({
      lecture_id: lectureA!.id,
      user_id: userAId,
      segment_index: 0,
      content: "Unauthorized segment",
    });
    expect(bInsertForeign).not.toBeNull();
  });
});
