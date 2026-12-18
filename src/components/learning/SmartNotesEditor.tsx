"use client";

import * as React from "react";
import {
  Bookmark,
  BookOpen,
  CheckCircle2,
  Copy,
  Download,
  Loader2,
  Save,
  Search,
} from "lucide-react";
import { toast } from "sonner";
import type { LearningNotesRecord, NotesTopicItem } from "@/components/learning/NotesViewer";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { formatTimestamp } from "@/lib/transcripts/timestamps";

export interface EditableNotesRecord extends LearningNotesRecord {
  personal_notes?: string;
  bookmarked_topics?: number[];
  completed_topics?: number[];
  is_user_edited?: boolean;
}

export function SmartNotesEditor({
  lectureTitle,
  notes,
}: {
  lectureTitle: string;
  notes: EditableNotesRecord | null;
}) {
  const [overview, setOverview] = React.useState(notes?.detailed_summary ?? "");
  const [personalNotes, setPersonalNotes] = React.useState(notes?.personal_notes ?? "");
  const [topics, setTopics] = React.useState<NotesTopicItem[]>(notes?.topics ?? []);
  const [bookmarks, setBookmarks] = React.useState<number[]>(notes?.bookmarked_topics ?? []);
  const [completed, setCompleted] = React.useState<number[]>(notes?.completed_topics ?? []);
  const [search, setSearch] = React.useState("");
  const [saveState, setSaveState] = React.useState<"saved" | "unsaved" | "saving">("saved");
  const isFirstRender = React.useRef(true);

  const saveToServer = React.useCallback(
    async (silent = false) => {
      if (!notes) return;
      setSaveState("saving");
      try {
        const res = await fetch(`/api/notes/${notes.id}`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            detailedSummary: overview,
            personalNotes,
            topics,
            bookmarkedTopics: bookmarks,
            completedTopics: completed,
          }),
        });
        if (!res.ok) {
          setSaveState("unsaved");
          if (!silent) toast.error("Unable to save notes.");
          return;
        }
        setSaveState("saved");
        if (!silent) toast.success("Notes saved");
      } catch {
        setSaveState("unsaved");
        if (!silent) toast.error("Network error saving notes.");
      }
    },
    [notes, overview, personalNotes, topics, bookmarks, completed]
  );

  // Debounced autosave
  React.useEffect(() => {
    if (isFirstRender.current) {
      isFirstRender.current = false;
      return;
    }
    setSaveState("unsaved");
    const timer = setTimeout(() => {
      void saveToServer(true);
    }, 1500);
    return () => clearTimeout(timer);
  }, [overview, personalNotes, topics, bookmarks, completed, saveToServer]);

  // Warn on unsaved changes before leaving page
  React.useEffect(() => {
    const onBeforeUnload = (e: BeforeUnloadEvent) => {
      if (saveState !== "saved") {
        e.preventDefault();
      }
    };
    window.addEventListener("beforeunload", onBeforeUnload);
    return () => window.removeEventListener("beforeunload", onBeforeUnload);
  }, [saveState]);

  if (!notes) {
    return (
      <EmptyState
        icon={BookOpen}
        title="Structured notes not generated yet"
        description="Click 'Generate Notes' above to produce editable topic-wise notes with source references."
      />
    );
  }

  function toggleBookmark(idx: number) {
    setBookmarks((prev) =>
      prev.includes(idx) ? prev.filter((i) => i !== idx) : [...prev, idx]
    );
  }

  function toggleCompleted(idx: number) {
    setCompleted((prev) =>
      prev.includes(idx) ? prev.filter((i) => i !== idx) : [...prev, idx]
    );
  }

  function updateTopicExplanation(idx: number, val: string) {
    setTopics((prev) => prev.map((t, i) => (i === idx ? { ...t, explanation: val } : t)));
  }

  function buildExportText(markdown: boolean) {
    const lines = [
      markdown ? `# ${lectureTitle}` : lectureTitle,
      "",
      markdown ? "## Overview" : "OVERVIEW",
      overview,
      "",
    ];
    topics.forEach((t, i) => {
      lines.push(markdown ? `## ${i + 1}. ${t.title}` : `${i + 1}. ${t.title}`, t.explanation, "");
    });
    if (personalNotes.trim()) {
      lines.push(markdown ? "## Personal Notes" : "PERSONAL NOTES", personalNotes.trim(), "");
    }
    return lines.join("\n");
  }

  function downloadFile(content: string, ext: "md" | "txt") {
    const blob = new Blob([content], { type: "text/plain;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${lectureTitle.replace(/[^a-z0-9]+/gi, "-").toLowerCase()}-notes.${ext}`;
    a.click();
    URL.revokeObjectURL(url);
  }

  const q = search.trim().toLowerCase();
  const visibleTopics = topics
    .map((t, idx) => ({ topic: t, idx }))
    .filter(({ topic }) => {
      if (!q) return true;
      return (
        topic.title.toLowerCase().includes(q) ||
        topic.explanation.toLowerCase().includes(q)
      );
    });

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="relative w-full sm:w-72">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#A1A1AA]" />
          <Input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search within notes..."
            className="pl-9"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Badge variant={saveState === "saved" ? "success" : "warning"}>
            {saveState === "saving"
              ? "Saving..."
              : saveState === "saved"
                ? "All changes saved"
                : "Unsaved changes"}
          </Badge>
          <Button size="sm" variant="secondary" onClick={() => saveToServer(false)}>
            {saveState === "saving" ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <Save className="h-3.5 w-3.5" />
            )}
            Save
          </Button>
          <Button
            size="sm"
            variant="outline"
            onClick={() => {
              void navigator.clipboard.writeText(buildExportText(true));
              toast.success("Notes copied to clipboard");
            }}
          >
            <Copy className="h-3.5 w-3.5" />
            Copy
          </Button>
          <Button
            size="sm"
            variant="outline"
            onClick={() => downloadFile(buildExportText(true), "md")}
          >
            <Download className="h-3.5 w-3.5" />
            .md
          </Button>
          <Button
            size="sm"
            variant="outline"
            onClick={() => downloadFile(buildExportText(false), "txt")}
          >
            .txt
          </Button>
        </div>
      </div>

      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-sm">Overview</CardTitle>
        </CardHeader>
        <CardContent>
          <Textarea
            value={overview}
            onChange={(e) => setOverview(e.target.value)}
            rows={3}
            aria-label="Lecture overview"
          />
        </CardContent>
      </Card>

      {visibleTopics.map(({ topic, idx }) => {
        const isBookmarked = bookmarks.includes(idx);
        const isDone = completed.includes(idx);
        return (
          <Card key={idx} className={isDone ? "border-[#22C55E]/40" : undefined}>
            <CardHeader className="pb-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <CardTitle className="text-base text-[#A3E635]">
                  {idx + 1}. {topic.title}
                </CardTitle>
                <div className="flex items-center gap-1.5">
                  {topic.sourceReferences.map((ref) => (
                    <Badge key={ref.segmentIndex} variant="outline" className="font-mono text-[11px]">
                      {ref.timestampSeconds !== null
                        ? formatTimestamp(ref.timestampSeconds)
                        : `seg:${ref.segmentIndex}`}
                    </Badge>
                  ))}
                  <Button
                    size="sm"
                    variant={isBookmarked ? "secondary" : "ghost"}
                    onClick={() => toggleBookmark(idx)}
                    aria-label="Bookmark topic"
                  >
                    <Bookmark
                      className={`h-3.5 w-3.5 ${isBookmarked ? "text-[#A3E635]" : ""}`}
                    />
                  </Button>
                  <Button
                    size="sm"
                    variant={isDone ? "secondary" : "ghost"}
                    onClick={() => toggleCompleted(idx)}
                    aria-label="Mark topic completed"
                  >
                    <CheckCircle2
                      className={`h-3.5 w-3.5 ${isDone ? "text-[#22C55E]" : ""}`}
                    />
                  </Button>
                </div>
              </div>
            </CardHeader>
            <CardContent className="space-y-3">
              <Textarea
                value={topic.explanation}
                onChange={(e) => updateTopicExplanation(idx, e.target.value)}
                rows={4}
                aria-label={`Explanation for ${topic.title}`}
              />
              {topic.supplementaryExplanation && (
                <div className="rounded-lg border border-[#27272A] bg-[#18181B] p-3 text-xs text-[#A1A1AA]">
                  <span className="font-semibold text-[#FAFAFA]">
                    [Supplementary AI Explanation]:{" "}
                  </span>
                  {topic.supplementaryExplanation}
                </div>
              )}
            </CardContent>
          </Card>
        );
      })}

      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-sm">Personal Notes (Learner-Written)</CardTitle>
        </CardHeader>
        <CardContent>
          <Textarea
            value={personalNotes}
            onChange={(e) => setPersonalNotes(e.target.value)}
            rows={4}
            placeholder="Add your own reminders, mnemonics, or exam notes here..."
          />
        </CardContent>
      </Card>
    </div>
  );
}
