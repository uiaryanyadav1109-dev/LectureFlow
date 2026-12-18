"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  CheckSquare,
  ExternalLink,
  Layers,
  Loader2,
  MessageSquare,
  Pencil,
  Trash2,
} from "lucide-react";
import { toast } from "sonner";
import {
  GenerationControls,
  type GenerationJobRecord,
} from "@/components/learning/GenerationControls";
import { type LearningNotesRecord } from "@/components/learning/NotesViewer";
import { SmartNotesEditor } from "@/components/learning/SmartNotesEditor";
import { SummaryViewer, type SummaryRecord } from "@/components/learning/SummaryViewer";
import { TopicsViewer, type ExtractedTopicRecord } from "@/components/learning/TopicsViewer";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { EmptyState } from "@/components/ui/empty-state";
import { Input } from "@/components/ui/input";
import { PageHeader } from "@/components/ui/page-header";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { formatTimestamp } from "@/lib/transcripts/timestamps";
import type { Lecture } from "@/types/database";

interface SegmentItem {
  id: string;
  segment_index: number;
  start_seconds: number | null;
  end_seconds: number | null;
  speaker: string | null;
  content: string;
}

interface GeneratedPayload {
  shortSummary: SummaryRecord | null;
  detailedSummary: SummaryRecord | null;
  notes: LearningNotesRecord | null;
  topics: ExtractedTopicRecord[];
  jobs: GenerationJobRecord[];
}

export function LectureDetailClient({
  lecture,
  segments,
  generated,
}: {
  lecture: Lecture;
  segments: SegmentItem[];
  generated: GeneratedPayload | null;
}) {
  const router = useRouter();
  const [title, setTitle] = React.useState(lecture.title);
  const [renameOpen, setRenameOpen] = React.useState(false);
  const [newTitle, setNewTitle] = React.useState(lecture.title);
  const [savingTitle, setSavingTitle] = React.useState(false);
  const [deleteOpen, setDeleteOpen] = React.useState(false);
  const [deleting, setDeleting] = React.useState(false);
  const [activeSegId, setActiveSegId] = React.useState<string | null>(null);
  const [generatingPractice, setGeneratingPractice] = React.useState<"flashcards" | "quiz" | null>(
    null
  );

  async function handleGeneratePractice(kind: "flashcards" | "quiz") {
    setGeneratingPractice(kind);
    try {
      const res = await fetch(`/api/lectures/${lecture.id}/generate/${kind}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({}),
      });
      const payload = await res.json().catch(() => null);
      if (!res.ok) {
        toast.error(payload?.error?.message ?? `Unable to generate ${kind}.`);
        return;
      }
      if (kind === "flashcards") {
        toast.success(`Generated ${payload.data.cardCount} flashcards!`);
        router.push(`/flashcards/${payload.data.deckId}`);
      } else {
        toast.success(`Generated ${payload.data.questionCount}-question quiz!`);
        router.push(`/quizzes/${payload.data.quizId}`);
      }
    } finally {
      setGeneratingPractice(null);
    }
  }

  const timestampedSegments = React.useMemo(
    () => segments.filter((s) => s.start_seconds !== null),
    [segments]
  );

  async function handleRename(e: React.FormEvent) {
    e.preventDefault();
    if (newTitle.trim().length < 2) return;
    setSavingTitle(true);
    try {
      const res = await fetch(`/api/lectures/${lecture.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ title: newTitle.trim() }),
      });
      const payload = await res.json().catch(() => null);
      if (!res.ok) {
        toast.error(payload?.error?.message ?? "Unable to rename lecture.");
        return;
      }
      setTitle(newTitle.trim());
      setRenameOpen(false);
      toast.success("Lecture renamed");
      router.refresh();
    } finally {
      setSavingTitle(false);
    }
  }

  async function handleDelete() {
    setDeleting(true);
    try {
      const res = await fetch(`/api/lectures/${lecture.id}`, { method: "DELETE" });
      if (!res.ok) {
        toast.error("Unable to delete lecture.");
        return;
      }
      toast.success("Lecture deleted");
      router.push("/lectures");
      router.refresh();
    } finally {
      setDeleting(false);
    }
  }

  function jumpToSegment(segId: string) {
    setActiveSegId(segId);
    const el = document.getElementById(`seg-${segId}`);
    el?.scrollIntoView({ behavior: "smooth", block: "center" });
  }

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <PageHeader
        title={title}
        description={
          lecture.channel_name
            ? `${lecture.channel_name} • ${segments.length} transcript segments`
            : `${segments.length} transcript segments`
        }
        breadcrumbs={[
          { label: "Overview", href: "/dashboard" },
          { label: "My Lectures", href: "/lectures" },
          { label: title },
        ]}
        actions={
          <div className="flex items-center gap-2">
            <Badge variant={lecture.status === "completed" ? "success" : "accent"}>
              {lecture.status}
            </Badge>

            <Dialog open={renameOpen} onOpenChange={setRenameOpen}>
              <DialogTrigger asChild>
                <Button variant="outline" size="sm">
                  <Pencil className="h-3.5 w-3.5" />
                  Rename
                </Button>
              </DialogTrigger>
              <DialogContent>
                <DialogHeader>
                  <DialogTitle>Rename lecture</DialogTitle>
                  <DialogDescription>Update the display title for this lecture.</DialogDescription>
                </DialogHeader>
                <form onSubmit={handleRename} className="space-y-4">
                  <Input
                    value={newTitle}
                    onChange={(e) => setNewTitle(e.target.value)}
                    minLength={2}
                    maxLength={200}
                    required
                  />
                  <DialogFooter>
                    <Button
                      type="button"
                      variant="outline"
                      onClick={() => setRenameOpen(false)}
                      disabled={savingTitle}
                    >
                      Cancel
                    </Button>
                    <Button type="submit" disabled={savingTitle}>
                      {savingTitle ? <Loader2 className="h-4 w-4 animate-spin" /> : "Save"}
                    </Button>
                  </DialogFooter>
                </form>
              </DialogContent>
            </Dialog>

            <Dialog open={deleteOpen} onOpenChange={setDeleteOpen}>
              <DialogTrigger asChild>
                <Button variant="ghost" size="sm" className="text-[#EF4444]">
                  <Trash2 className="h-3.5 w-3.5" />
                  Delete
                </Button>
              </DialogTrigger>
              <DialogContent>
                <DialogHeader>
                  <DialogTitle>Delete this lecture?</DialogTitle>
                  <DialogDescription>
                    This permanently removes the lecture, uploaded source files, and all transcript
                    segments.
                  </DialogDescription>
                </DialogHeader>
                <DialogFooter>
                  <Button
                    variant="outline"
                    onClick={() => setDeleteOpen(false)}
                    disabled={deleting}
                  >
                    Cancel
                  </Button>
                  <Button variant="destructive" onClick={handleDelete} disabled={deleting}>
                    {deleting ? <Loader2 className="h-4 w-4 animate-spin" /> : "Confirm Delete"}
                  </Button>
                </DialogFooter>
              </DialogContent>
            </Dialog>
          </div>
        }
      />

      {lecture.thumbnail_url && (
        <Card>
          <CardContent className="flex flex-col gap-4 p-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-center gap-4">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={lecture.thumbnail_url}
                alt={title}
                className="h-16 w-28 rounded-lg border border-[#27272A] object-cover"
              />
              <div className="space-y-1">
                <p className="text-sm font-medium text-[#FAFAFA]">
                  {lecture.channel_name ?? "YouTube Source"}
                </p>
                <p className="text-xs text-[#A1A1AA]">
                  Source: {lecture.source_kind.replace("_", " ")}
                </p>
              </div>
            </div>
            {lecture.youtube_url && (
              <Button variant="secondary" size="sm" asChild>
                <a href={lecture.youtube_url} target="_blank" rel="noreferrer">
                  Watch on YouTube
                  <ExternalLink className="h-3.5 w-3.5" />
                </a>
              </Button>
            )}
          </CardContent>
        </Card>
      )}

      <GenerationControls
        lectureId={lecture.id}
        hasTranscript={segments.length > 0}
        jobs={generated?.jobs ?? []}
        onGenerated={() => router.refresh()}
      />

      <Tabs defaultValue={generated?.notes ? "notes" : "transcript"}>
        <TabsList className="flex-wrap">
          <TabsTrigger value="transcript">Transcript ({segments.length})</TabsTrigger>
          <TabsTrigger value="summaries">Summaries</TabsTrigger>
          <TabsTrigger value="notes">Structured Notes</TabsTrigger>
          <TabsTrigger value="topics">Topics ({generated?.topics.length ?? 0})</TabsTrigger>
          <TabsTrigger value="flashcards">Flashcards</TabsTrigger>
          <TabsTrigger value="quizzes">Quizzes</TabsTrigger>
          <TabsTrigger value="tutor">AI Tutor</TabsTrigger>
        </TabsList>

        <TabsContent value="transcript" className="space-y-4">
          {timestampedSegments.length > 0 && (
            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-xs font-medium text-[#A1A1AA]">
                  Timestamp Navigation
                </CardTitle>
              </CardHeader>
              <CardContent className="flex flex-wrap gap-1.5">
                {timestampedSegments.slice(0, 24).map((seg) => (
                  <button
                    key={seg.id}
                    type="button"
                    onClick={() => jumpToSegment(seg.id)}
                    className={`rounded border px-2 py-0.5 font-mono text-xs transition ${
                      activeSegId === seg.id
                        ? "border-[#A3E635] bg-[#A3E635]/15 text-[#A3E635]"
                        : "border-[#27272A] bg-[#18181B] text-[#A1A1AA] hover:text-[#FAFAFA]"
                    }`}
                  >
                    {formatTimestamp(seg.start_seconds)}
                  </button>
                ))}
              </CardContent>
            </Card>
          )}

          <Card>
            <CardHeader>
              <CardTitle className="text-base">Normalized Transcript Segments</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              {segments.length === 0 ? (
                <p className="text-sm text-[#A1A1AA]">
                  No transcript segments stored for this lecture yet.
                </p>
              ) : (
                segments.map((seg) => {
                  const ts = formatTimestamp(seg.start_seconds);
                  return (
                    <div
                      key={seg.id}
                      id={`seg-${seg.id}`}
                      className={`rounded-lg border p-3.5 transition ${
                        activeSegId === seg.id
                          ? "border-[#A3E635]/60 bg-[#18181B]"
                          : "border-[#27272A] bg-[#18181B]/60"
                      }`}
                    >
                      <div className="mb-1 flex items-center gap-2">
                        {ts && <span className="font-mono text-xs text-[#A3E635]">[{ts}]</span>}
                        {seg.speaker && (
                          <Badge variant="outline" className="text-[11px]">
                            {seg.speaker}
                          </Badge>
                        )}
                      </div>
                      <p className="text-sm leading-relaxed text-[#FAFAFA]">{seg.content}</p>
                    </div>
                  );
                })
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="summaries">
          <SummaryViewer
            shortSummary={generated?.shortSummary ?? null}
            detailedSummary={generated?.detailedSummary ?? null}
          />
        </TabsContent>

        <TabsContent value="notes">
          <SmartNotesEditor lectureTitle={title} notes={generated?.notes ?? null} />
        </TabsContent>

        <TabsContent value="topics">
          <TopicsViewer topics={generated?.topics ?? []} />
        </TabsContent>

        <TabsContent value="flashcards">
          <EmptyState
            icon={Layers}
            title="Generate Active-Recall Flashcards"
            description="Create a spaced-repetition flashcard deck grounded in this lecture's transcript."
            action={
              <Button
                disabled={segments.length === 0 || generatingPractice !== null}
                onClick={() => handleGeneratePractice("flashcards")}
              >
                {generatingPractice === "flashcards" ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Layers className="h-4 w-4" />
                )}
                Generate Flashcards
              </Button>
            }
          />
        </TabsContent>

        <TabsContent value="quizzes">
          <EmptyState
            icon={CheckSquare}
            title="Generate Assessment Quiz"
            description="Create a server-graded MCQ, True/False, and short-answer quiz from this lecture."
            action={
              <Button
                disabled={segments.length === 0 || generatingPractice !== null}
                onClick={() => handleGeneratePractice("quiz")}
              >
                {generatingPractice === "quiz" ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <CheckSquare className="h-4 w-4" />
                )}
                Generate Quiz
              </Button>
            }
          />
        </TabsContent>

        <TabsContent value="tutor">
          <EmptyState
            icon={MessageSquare}
            title="Ask the Personalized AI Tutor"
            description="Launch a source-grounded tutor session pre-loaded with this lecture's transcript, notes, and your Geniffy memory."
            action={
              <Button asChild>
                <Link href={`/tutor?lectureId=${lecture.id}`}>
                  <MessageSquare className="h-4 w-4" />
                  Open in AI Tutor
                </Link>
              </Button>
            }
          />
        </TabsContent>
      </Tabs>
    </div>
  );
}
