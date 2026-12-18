import "server-only";
import { createClient } from "@/lib/supabase/server";
import type { TeachingMode } from "@/lib/tutor/tutor-config";

export async function listConversations(userId: string, search?: string) {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("tutor_conversations")
    .select("*, lectures(id, title)")
    .eq("user_id", userId)
    .order("updated_at", { ascending: false });

  if (error) throw new Error("Unable to load conversations.");

  const list = data ?? [];
  if (!search?.trim()) return list;
  const q = search.trim().toLowerCase();
  return list.filter((c) =>
    String(c.title ?? "")
      .toLowerCase()
      .includes(q)
  );
}

export async function createConversation(params: {
  userId: string;
  lectureId?: string | null;
  title?: string;
  teachingMode: TeachingMode;
}) {
  const supabase = await createClient();

  if (params.lectureId) {
    const { data: lec } = await supabase
      .from("lectures")
      .select("id, title")
      .eq("id", params.lectureId)
      .eq("user_id", params.userId)
      .maybeSingle();

    if (!lec) return null;
  }

  const { data, error } = await supabase
    .from("tutor_conversations")
    .insert({
      user_id: params.userId,
      lecture_id: params.lectureId ?? null,
      title: params.title ?? "New Tutor Session",
      teaching_mode: params.teachingMode,
    })
    .select("*, lectures(id, title)")
    .single();

  if (error || !data) throw new Error("Unable to create conversation.");
  return data;
}

export async function getConversationWithMessages(userId: string, conversationId: string) {
  const supabase = await createClient();
  const { data: conversation } = await supabase
    .from("tutor_conversations")
    .select("*, lectures(id, title)")
    .eq("id", conversationId)
    .eq("user_id", userId)
    .maybeSingle();

  if (!conversation) return null;

  const { data: messages } = await supabase
    .from("tutor_messages")
    .select("*")
    .eq("conversation_id", conversationId)
    .eq("user_id", userId)
    .order("created_at", { ascending: true });

  return {
    conversation,
    messages: messages ?? [],
  };
}

export async function updateConversation(
  userId: string,
  conversationId: string,
  input: {
    title?: string;
    teachingMode?: TeachingMode;
    lectureId?: string | null;
  }
) {
  const supabase = await createClient();
  const payload: Record<string, unknown> = {};
  if (input.title !== undefined) payload.title = input.title;
  if (input.teachingMode !== undefined) payload.teaching_mode = input.teachingMode;
  if (input.lectureId !== undefined) payload.lecture_id = input.lectureId;

  const { data } = await supabase
    .from("tutor_conversations")
    .update(payload)
    .eq("id", conversationId)
    .eq("user_id", userId)
    .select("*, lectures(id, title)")
    .maybeSingle();

  return data ?? null;
}

export async function deleteConversation(userId: string, conversationId: string): Promise<boolean> {
  const supabase = await createClient();
  const { error, count } = await supabase
    .from("tutor_conversations")
    .delete({ count: "exact" })
    .eq("id", conversationId)
    .eq("user_id", userId);

  return !error && (count ?? 0) > 0;
}

export async function prepareRegenerateLastUserPrompt(
  userId: string,
  conversationId: string
): Promise<string | null> {
  const supabase = await createClient();
  const { data: messages } = await supabase
    .from("tutor_messages")
    .select("id, role, content")
    .eq("conversation_id", conversationId)
    .eq("user_id", userId)
    .order("created_at", { ascending: false })
    .limit(4);

  if (!messages || messages.length === 0) return null;

  const latest = messages[0];
  if (latest.role === "assistant") {
    await supabase.from("tutor_messages").delete().eq("id", latest.id).eq("user_id", userId);
  }

  const lastUser = messages.find((m) => m.role === "user");
  return lastUser ? String(lastUser.content) : null;
}
