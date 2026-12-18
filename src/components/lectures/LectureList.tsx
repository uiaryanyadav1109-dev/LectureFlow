"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { BookOpen, PlusCircle, Search, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { EmptyState } from "@/components/ui/empty-state";
import { Input } from "@/components/ui/input";
import type { Lecture } from "@/types/database";

export function LectureList({ initialLectures }: { initialLectures: Lecture[] }) {
  const router = useRouter();
  const [lectures, setLectures] = React.useState<Lecture[]>(initialLectures);
  const [confirmDeleteLecture, setConfirmDeleteLecture] = React.useState<Lecture | null>(null);
  const [deletingId, setDeletingId] = React.useState<string | null>(null);
  const [search, setSearch] = React.useState("");
  const [sourceFilter, setSourceFilter] = React.useState("all");
  const [statusFilter, setStatusFilter] = React.useState("all");
  const [sortOrder, setSortOrder] = React.useState<"newest" | "oldest">("newest");

  const filtered = React.useMemo(() => {
    const q = search.trim().toLowerCase();
    return lectures
      .filter((l) => {
        if (
          q &&
          !l.title.toLowerCase().includes(q) &&
          !(l.channel_name ?? "").toLowerCase().includes(q)
        ) {
          return false;
        }
        if (sourceFilter !== "all" && l.source_kind !== sourceFilter) return false;
        if (statusFilter !== "all" && l.status !== statusFilter) return false;
        return true;
      })
      .sort((a, b) => {
        const diff = new Date(b.created_at).getTime() - new Date(a.created_at).getTime();
        return sortOrder === "newest" ? diff : -diff;
      });
  }, [lectures, search, sourceFilter, statusFilter, sortOrder]);

  async function handleDelete(id: string) {
    setDeletingId(id);
    try {
      const res = await fetch(`/api/lectures/${id}`, { method: "DELETE" });
      if (!res.ok) {
        toast.error("Unable to delete lecture.");
        return;
      }
      setLectures((prev) => prev.filter((l) => l.id !== id));
      setConfirmDeleteLecture(null);
      toast.success("Lecture deleted");
      router.refresh();
    } finally {
      setDeletingId(null);
    }
  }

  if (lectures.length === 0) {
    return (
      <EmptyState
        icon={BookOpen}
        title="No lectures imported yet"
        description="Import a YouTube lecture with a .txt, .srt, or .vtt transcript, or paste your own notes."
        action={
          <Button asChild>
            <Link href="/lectures/new">
              <PlusCircle className="h-4 w-4" />
              Import First Lecture
            </Link>
          </Button>
        }
      />
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#A1A1AA]" />
          <Input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search lectures by title or channel..."
            className="pl-9"
          />
        </div>

        <select
          value={sourceFilter}
          onChange={(e) => setSourceFilter(e.target.value)}
          aria-label="Filter by source type"
          className="h-10 rounded-lg border border-[#27272A] bg-[#18181B] px-3 text-sm text-[#FAFAFA]"
        >
          <option value="all">All Sources</option>
          <option value="youtube">YouTube</option>
          <option value="transcript_file">Transcript File</option>
          <option value="pasted_notes">Pasted Notes</option>
        </select>

        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          aria-label="Filter by status"
          className="h-10 rounded-lg border border-[#27272A] bg-[#18181B] px-3 text-sm text-[#FAFAFA]"
        >
          <option value="all">All Statuses</option>
          <option value="completed">Completed</option>
          <option value="needs_transcript">Needs Transcript</option>
          <option value="processing">Processing</option>
          <option value="failed">Failed</option>
          <option value="draft">Draft</option>
        </select>

        <select
          value={sortOrder}
          onChange={(e) => setSortOrder(e.target.value as "newest" | "oldest")}
          aria-label="Sort by date"
          className="h-10 rounded-lg border border-[#27272A] bg-[#18181B] px-3 text-sm text-[#FAFAFA]"
        >
          <option value="newest">Newest First</option>
          <option value="oldest">Oldest First</option>
        </select>
      </div>

      {filtered.length === 0 ? (
        <EmptyState
          icon={Search}
          title="No matching lectures"
          description="Try clearing your search or filter selections."
        />
      ) : (
        <div className="grid gap-4 sm:grid-cols-2">
          {filtered.map((lec) => (
            <Card key={lec.id}>
              <CardContent className="flex flex-col justify-between gap-4 p-5">
                <div className="space-y-2">
                  <div className="flex items-start justify-between gap-2">
                    <Link
                      href={`/lectures/${lec.id}`}
                      className="text-base font-semibold text-[#FAFAFA] hover:text-[#A3E635]"
                    >
                      {lec.title}
                    </Link>
                    <Badge
                      variant={
                        lec.status === "failed"
                          ? "danger"
                          : lec.status === "completed"
                            ? "success"
                            : lec.status === "needs_transcript"
                              ? "warning"
                              : "accent"
                      }
                    >
                      {lec.status}
                    </Badge>
                  </div>
                  <p className="text-xs text-[#A1A1AA]">
                    {lec.channel_name ?? lec.source_kind.replace("_", " ")} •{" "}
                    {new Date(lec.created_at).toLocaleDateString()}
                  </p>
                </div>

                <div className="flex items-center justify-between pt-2">
                  <Button variant="secondary" size="sm" asChild>
                    <Link href={`/lectures/${lec.id}`}>Open Workspace</Link>
                  </Button>
                  <Button
                    variant="ghost"
                    size="sm"
                    aria-label={`Delete ${lec.title}`}
                    onClick={() => setConfirmDeleteLecture(lec)}
                    disabled={deletingId === lec.id}
                    className="text-[#A1A1AA] hover:text-[#EF4444]"
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      <Dialog
        open={confirmDeleteLecture !== null}
        onOpenChange={(open) => {
          if (!open) setConfirmDeleteLecture(null);
        }}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Delete Lecture</DialogTitle>
            <DialogDescription>
              Are you sure you want to delete &ldquo;{confirmDeleteLecture?.title}&rdquo;? This will
              permanently remove the lecture, its transcript segments, and generated study
              materials.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => setConfirmDeleteLecture(null)}
              disabled={deletingId !== null}
            >
              Cancel
            </Button>
            <Button
              variant="destructive"
              disabled={!confirmDeleteLecture || deletingId !== null}
              onClick={() => {
                if (confirmDeleteLecture) {
                  void handleDelete(confirmDeleteLecture.id);
                }
              }}
            >
              {deletingId ? "Deleting..." : "Delete Lecture"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
