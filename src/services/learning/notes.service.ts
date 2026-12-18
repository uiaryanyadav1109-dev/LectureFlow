import "server-only";
import { createClient } from "@/lib/supabase/server";
import type { NotesTopicItem } from "@/components/learning/NotesViewer";

export async function listUserNotes(userId: string, search?: string) {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("learning_notes")
    .select("*, lectures!inner(id, title, channel_name)")
    .eq("user_id", userId)
    .order("updated_at", { ascending: false });

  if (error) {
    throw new Error("Unable to load notes.");
  }

  const items = data ?? [];
  if (!search?.trim()) return items;

  const q = search.trim().toLowerCase();
  return items.filter((row) => {
    const lectureTitle = ((row.lectures as { title?: string })?.title ?? "").toLowerCase();
    const overview = String(row.detailed_summary ?? "").toLowerCase();
    const personal = String(row.personal_notes ?? "").toLowerCase();
    return lectureTitle.includes(q) || overview.includes(q) || personal.includes(q);
  });
}

export async function getNoteById(userId: string, noteId: string) {
  const supabase = await createClient();
  const { data } = await supabase
    .from("learning_notes")
    .select("*, lectures(id, title)")
    .eq("id", noteId)
    .eq("user_id", userId)
    .maybeSingle();

  return data ?? null;
}

export async function updateNote(
  userId: string,
  noteId: string,
  input: {
    detailedSummary?: string;
    personalNotes?: string;
    topics?: NotesTopicItem[];
    bookmarkedTopics?: number[];
    completedTopics?: number[];
  }
) {
  const supabase = await createClient();
  const existing = await getNoteById(userId, noteId);
  if (!existing) return null;

  // Preserve original sourceReferences on edited topic items
  const existingTopics = (existing.topics as NotesTopicItem[]) ?? [];
  const mergedTopics = input.topics
    ? input.topics.map((edited, idx) => ({
        ...edited,
        sourceReferences:
          edited.sourceReferences?.length > 0
            ? edited.sourceReferences
            : (existingTopics[idx]?.sourceReferences ?? []),
      }))
    : undefined;

  const updatePayload: Record<string, unknown> = {
    is_user_edited: true,
  };
  if (input.detailedSummary !== undefined) updatePayload.detailed_summary = input.detailedSummary;
  if (input.personalNotes !== undefined) updatePayload.personal_notes = input.personalNotes;
  if (mergedTopics !== undefined) updatePayload.topics = mergedTopics;
  if (input.bookmarkedTopics !== undefined)
    updatePayload.bookmarked_topics = input.bookmarkedTopics;
  if (input.completedTopics !== undefined) updatePayload.completed_topics = input.completedTopics;

  const { data, error } = await supabase
    .from("learning_notes")
    .update(updatePayload)
    .eq("id", noteId)
    .eq("user_id", userId)
    .select()
    .single();

  if (error) {
    throw new Error("Unable to update notes.");
  }

  return data;
}

export async function deleteNote(userId: string, noteId: string): Promise<boolean> {
  const supabase = await createClient();
  const { error, count } = await supabase
    .from("learning_notes")
    .delete({ count: "exact" })
    .eq("id", noteId)
    .eq("user_id", userId);

  return !error && (count ?? 0) > 0;
}

export function formatNotesAsMarkdown(note: {
  title: string;
  detailed_summary: string;
  personal_notes?: string;
  topics: NotesTopicItem[];
  short_summary: string[];
}): string {
  const lines: string[] = [`# ${note.title}`, "", "## Overview", note.detailed_summary, ""];

  note.topics.forEach((topic, idx) => {
    lines.push(`## ${idx + 1}. ${topic.title}`, "", topic.explanation, "");
    if (topic.definitions.length > 0) {
      lines.push("### Definitions");
      topic.definitions.forEach((d) => lines.push(`- **${d.term}**: ${d.definition}`));
      lines.push("");
    }
    if (topic.examples.length > 0) {
      lines.push("### Examples");
      topic.examples.forEach((ex) => lines.push(`- ${ex}`));
      lines.push("");
    }
    if (topic.supplementaryExplanation) {
      lines.push(`> **[Supplementary Explanation]:** ${topic.supplementaryExplanation}`, "");
    }
  });

  if (note.short_summary.length > 0) {
    lines.push("## Key Takeaways");
    note.short_summary.forEach((t) => lines.push(`- ${t}`));
    lines.push("");
  }

  if (note.personal_notes?.trim()) {
    lines.push("## Personal Notes", note.personal_notes.trim(), "");
  }

  return lines.join("\n");
}
