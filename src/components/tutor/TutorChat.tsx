"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { MessageSquare, Plus, RefreshCw, Search, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { ChatInput } from "@/components/tutor/ChatInput";
import { ChatMessage, type TutorMessageItem } from "@/components/tutor/ChatMessage";
import { SuggestedQuestions } from "@/components/tutor/SuggestedQuestions";
import { TutorSettings } from "@/components/tutor/TutorSettings";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { Input } from "@/components/ui/input";
import type { TeachingMode } from "@/lib/tutor/tutor-config";
import type { VerifiedTutorSource } from "@/lib/tutor/tutor-schemas";

export interface ConversationSummary {
  id: string;
  title: string;
  lecture_id: string | null;
  teaching_mode: TeachingMode;
  updated_at: string;
}

export function TutorChat({
  initialConversations,
  initialMessages,
  lectures,
  initialLectureId,
}: {
  initialConversations: ConversationSummary[];
  initialMessages: TutorMessageItem[];
  lectures: Array<{ id: string; title: string }>;
  initialLectureId?: string | null;
}) {
  const router = useRouter();
  const [conversations, setConversations] =
    React.useState<ConversationSummary[]>(initialConversations);
  const [activeId, setActiveId] = React.useState<string | null>(
    initialConversations[0]?.id ?? null
  );
  const [messages, setMessages] = React.useState<TutorMessageItem[]>(initialMessages);
  const [input, setInput] = React.useState("");
  const [streaming, setStreaming] = React.useState(false);
  const [suggestions, setSuggestions] = React.useState<string[]>([
    "Explain the main idea of this lecture",
    "Give me a concrete example",
    "Test my understanding",
  ]);
  const [convSearch, setConvSearch] = React.useState("");
  const [selectedLectureId, setSelectedLectureId] = React.useState<string | null>(
    initialLectureId ?? initialConversations[0]?.lecture_id ?? lectures[0]?.id ?? null
  );
  const [teachingMode, setTeachingMode] = React.useState<TeachingMode>(
    initialConversations[0]?.teaching_mode ?? "standard"
  );
  const [programmingLanguage, setProgrammingLanguage] = React.useState("");
  const abortRef = React.useRef<AbortController | null>(null);

  const loadConversationMessages = React.useCallback(async (convId: string) => {
    const res = await fetch(`/api/tutor/conversations/${convId}`);
    if (!res.ok) return;
    const payload = await res.json().catch(() => null);
    if (!payload?.data) return;

    setMessages(payload.data.messages ?? []);
    if (payload.data.conversation) {
      setSelectedLectureId(payload.data.conversation.lecture_id ?? null);
      setTeachingMode(payload.data.conversation.teaching_mode ?? "standard");
    }
  }, []);

  async function handleSelectConversation(convId: string) {
    setActiveId(convId);
    await loadConversationMessages(convId);
  }

  async function createNewConversation(lectureIdOverride?: string | null) {
    const targetLectureId = lectureIdOverride !== undefined ? lectureIdOverride : selectedLectureId;
    const lectureTitle = lectures.find((l) => l.id === targetLectureId)?.title;
    const res = await fetch("/api/tutor/conversations", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        lectureId: targetLectureId,
        title: lectureTitle ? `Tutor: ${lectureTitle.slice(0, 60)}` : "New Tutor Session",
        teachingMode,
      }),
    });
    const payload = await res.json().catch(() => null);
    if (!res.ok || !payload?.data?.conversation) {
      toast.error(payload?.error?.message ?? "Unable to start conversation.");
      return null;
    }

    const created = payload.data.conversation as ConversationSummary;
    setConversations((prev) => [created, ...prev]);
    setActiveId(created.id);
    setMessages([]);
    return created.id;
  }

  async function handleDeleteConversation(id: string) {
    const res = await fetch(`/api/tutor/conversations/${id}`, { method: "DELETE" });
    if (!res.ok) {
      toast.error("Unable to delete conversation.");
      return;
    }
    const remaining = conversations.filter((c) => c.id !== id);
    setConversations(remaining);
    if (activeId === id) {
      setActiveId(remaining[0]?.id ?? null);
      setMessages([]);
    }
    toast.success("Conversation deleted");
  }

  async function streamEndpoint(url: string, body: Record<string, unknown> | undefined) {
    const controller = new AbortController();
    abortRef.current = controller;
    setStreaming(true);

    const tempAssistantId = `temp-assistant-${Date.now()}`;
    setMessages((prev) => [...prev, { id: tempAssistantId, role: "assistant", content: "" }]);

    try {
      const res = await fetch(url, {
        method: "POST",
        headers: body ? { "Content-Type": "application/json" } : undefined,
        body: body ? JSON.stringify(body) : undefined,
        signal: controller.signal,
      });

      if (!res.ok || !res.body) {
        const errJson = await res.json().catch(() => null);
        toast.error(errJson?.error?.message ?? "Tutor request failed.");
        setMessages((prev) => prev.filter((m) => m.id !== tempAssistantId));
        return;
      }

      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      let buffer = "";

      while (true) {
        const { value, done } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });
        const events = buffer.split("\n\n");
        buffer = events.pop() ?? "";

        for (const ev of events) {
          if (!ev.startsWith("data: ")) continue;
          const json = JSON.parse(ev.slice(6)) as {
            type: string;
            text?: string;
            message?: TutorMessageItem | string;
            sources?: VerifiedTutorSource[];
            suggestions?: string[];
          };

          if (json.type === "delta" && json.text) {
            setMessages((prev) =>
              prev.map((m) =>
                m.id === tempAssistantId ? { ...m, content: m.content + json.text } : m
              )
            );
          } else if (json.type === "done" && json.message && typeof json.message === "object") {
            const saved = json.message;
            setMessages((prev) =>
              prev.map((m) =>
                m.id === tempAssistantId ? { ...saved, sources: json.sources ?? saved.sources } : m
              )
            );
            if (json.suggestions) setSuggestions(json.suggestions);
          } else if (json.type === "error") {
            toast.error(typeof json.message === "string" ? json.message : "Streaming error.");
          }
        }
      }
    } catch (err) {
      if ((err as Error).name !== "AbortError") {
        toast.error("Connection interrupted while streaming response.");
      }
    } finally {
      setStreaming(false);
      abortRef.current = null;
      router.refresh();
    }
  }

  async function handleSend(overrideText?: string) {
    const text = (overrideText ?? input).trim();
    if (!text || streaming) return;

    let convId = activeId;
    if (!convId) {
      convId = await createNewConversation();
      if (!convId) return;
    }

    if (!overrideText) setInput("");
    setMessages((prev) => [...prev, { id: `user-${Date.now()}`, role: "user", content: text }]);

    await streamEndpoint(`/api/tutor/conversations/${convId}/messages`, {
      content: text,
      programmingLanguage: programmingLanguage || undefined,
    });
  }

  async function handleSettingsUpdate(nextLectureId: string | null, nextMode: TeachingMode) {
    setSelectedLectureId(nextLectureId);
    setTeachingMode(nextMode);
    if (!activeId) return;
    await fetch(`/api/tutor/conversations/${activeId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ lectureId: nextLectureId, teachingMode: nextMode }),
    });
  }

  async function handleSaveFeedback(kind: "preference" | "goal" | "struggle", statement: string) {
    if (!activeId) return;
    const res = await fetch(`/api/tutor/conversations/${activeId}/feedback`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ kind, statement }),
    });
    if (!res.ok) {
      toast.error("Unable to save to Geniffy memory.");
      return;
    }
    toast.success("Saved to your Geniffy memory space");
  }

  const filteredConversations = conversations.filter((c) =>
    c.title.toLowerCase().includes(convSearch.trim().toLowerCase())
  );

  return (
    <div className="grid min-h-[calc(100vh-11rem)] gap-4 lg:grid-cols-[260px_1fr]">
      {/* Conversation Sidebar */}
      <aside className="flex flex-col gap-3 rounded-xl border border-[#27272A] bg-[#111114] p-3">
        <Button size="sm" onClick={() => createNewConversation()} className="w-full">
          <Plus className="h-4 w-4" />
          New Conversation
        </Button>

        <div className="relative">
          <Search className="absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#A1A1AA]" />
          <Input
            value={convSearch}
            onChange={(e) => setConvSearch(e.target.value)}
            placeholder="Search chats..."
            className="h-8 pl-8 text-xs"
          />
        </div>

        <div className="flex-1 space-y-1 overflow-y-auto">
          {filteredConversations.map((c) => (
            <div
              key={c.id}
              className={`group flex items-center justify-between rounded-lg px-2.5 py-2 text-xs transition ${
                c.id === activeId
                  ? "bg-[#18181B] text-[#A3E635]"
                  : "text-[#A1A1AA] hover:bg-[#18181B]/60 hover:text-[#FAFAFA]"
              }`}
            >
              <button
                type="button"
                onClick={() => void handleSelectConversation(c.id)}
                className="min-w-0 flex-1 truncate text-left font-medium"
              >
                {c.title}
              </button>
              <button
                type="button"
                aria-label={`Delete ${c.title}`}
                onClick={() => handleDeleteConversation(c.id)}
                className="ml-1 opacity-70 transition focus-visible:opacity-100 hover:text-[#EF4444] lg:opacity-0 lg:group-hover:opacity-100"
              >
                <Trash2 className="h-3.5 w-3.5" />
              </button>
            </div>
          ))}
        </div>
      </aside>

      {/* Main Chat Panel */}
      <section className="flex flex-col rounded-xl border border-[#27272A] bg-[#111114]">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#27272A] p-3">
          <TutorSettings
            lectures={lectures}
            selectedLectureId={selectedLectureId}
            teachingMode={teachingMode}
            programmingLanguage={programmingLanguage}
            onLectureChange={(id) => handleSettingsUpdate(id, teachingMode)}
            onModeChange={(mode) => handleSettingsUpdate(selectedLectureId, mode)}
            onLanguageChange={setProgrammingLanguage}
          />
          {activeId && messages.length > 0 && (
            <Button
              size="sm"
              variant="ghost"
              disabled={streaming}
              onClick={() =>
                streamEndpoint(`/api/tutor/conversations/${activeId}/regenerate`, undefined)
              }
            >
              <RefreshCw className="h-3.5 w-3.5" />
              Regenerate
            </Button>
          )}
        </div>

        <div className="flex-1 space-y-4 overflow-y-auto p-4">
          {messages.length === 0 ? (
            <EmptyState
              icon={MessageSquare}
              title="Ask your Personalized AI Tutor"
              description="Ask about any lecture concept, request step-by-step examples, or switch to Practice Mode."
            />
          ) : (
            messages.map((msg) => (
              <ChatMessage key={msg.id} message={msg} onSaveFeedback={handleSaveFeedback} />
            ))
          )}
        </div>

        <div className="space-y-3 border-t border-[#27272A] p-4">
          <SuggestedQuestions
            suggestions={suggestions}
            disabled={streaming}
            onSelect={(prompt) => handleSend(prompt)}
          />
          <ChatInput
            value={input}
            onChange={setInput}
            onSend={() => handleSend()}
            onStop={() => abortRef.current?.abort()}
            streaming={streaming}
          />
        </div>
      </section>
    </div>
  );
}
