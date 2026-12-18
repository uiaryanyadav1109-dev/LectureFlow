"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { FileText, Info, Loader2, Upload, Youtube } from "lucide-react";
import { toast } from "sonner";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Textarea } from "@/components/ui/textarea";

interface YouTubePreview {
  videoId: string;
  canonicalUrl: string;
  title: string;
  channelName: string | null;
  thumbnailUrl: string;
  durationSeconds: number | null;
  captionNote: string;
}

const MAX_BYTES = 5 * 1024 * 1024;

function formatDuration(seconds: number | null): string {
  if (!seconds) return "Unknown duration";
  const mins = Math.floor(seconds / 60);
  const secs = seconds % 60;
  return `${mins}m ${secs}s`;
}

export function LectureImportWizard() {
  const router = useRouter();
  const [youtubeUrl, setYoutubeUrl] = React.useState("");
  const [fetchingMeta, setFetchingMeta] = React.useState(false);
  const [preview, setPreview] = React.useState<YouTubePreview | null>(null);
  const [title, setTitle] = React.useState("");

  const [inputMode, setInputMode] = React.useState<"file" | "notes">("file");
  const [selectedFile, setSelectedFile] = React.useState<File | null>(null);
  const [pastedNotes, setPastedNotes] = React.useState("");
  const [submitting, setSubmitting] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);

  async function handleFetchMetadata() {
    if (!youtubeUrl.trim()) return;
    setError(null);
    setFetchingMeta(true);
    try {
      const res = await fetch("/api/lectures/youtube-metadata", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ youtubeUrl: youtubeUrl.trim() }),
      });
      const payload = await res.json().catch(() => null);
      if (!res.ok) {
        setError(payload?.error?.message ?? "Unable to fetch YouTube metadata.");
        return;
      }

      const data = payload.data as YouTubePreview;
      setPreview(data);
      if (!title.trim()) {
        setTitle(data.title);
      }
      toast.success("YouTube metadata loaded");
    } catch {
      setError("Network error while fetching YouTube metadata.");
    } finally {
      setFetchingMeta(false);
    }
  }

  function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    setError(null);
    const file = e.target.files?.[0] ?? null;
    if (!file) {
      setSelectedFile(null);
      return;
    }
    if (file.size > MAX_BYTES) {
      setError("Transcript file exceeds the 5 MB limit.");
      setSelectedFile(null);
      return;
    }
    setSelectedFile(file);
    if (!title.trim()) {
      setTitle(file.name.replace(/\.(txt|srt|vtt)$/i, ""));
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);

    if (inputMode === "file" && !selectedFile) {
      setError("Please select a .txt, .srt, or .vtt transcript file.");
      return;
    }
    if (inputMode === "notes" && pastedNotes.trim().length < 50) {
      setError("Please paste at least 50 characters of lecture notes or transcript text.");
      return;
    }

    setSubmitting(true);
    try {
      const sourceKind = preview
        ? "youtube"
        : inputMode === "file"
          ? "transcript_file"
          : "pasted_notes";

      const createRes = await fetch("/api/lectures", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: title.trim() || undefined,
          sourceKind,
          youtubeUrl: preview?.canonicalUrl || (youtubeUrl.trim() || undefined),
        }),
      });
      const createPayload = await createRes.json().catch(() => null);
      if (!createRes.ok) {
        setError(createPayload?.error?.message ?? "Unable to create lecture.");
        return;
      }

      const lectureId = createPayload.data.lecture.id as string;

      let transcriptRes: Response;
      if (inputMode === "file" && selectedFile) {
        const formData = new FormData();
        formData.append("file", selectedFile);
        transcriptRes = await fetch(`/api/lectures/${lectureId}/transcript`, {
          method: "POST",
          body: formData,
        });
      } else {
        transcriptRes = await fetch(`/api/lectures/${lectureId}/transcript`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ sourceType: "pasted_notes", text: pastedNotes.trim() }),
        });
      }

      const transcriptPayload = await transcriptRes.json().catch(() => null);
      if (!transcriptRes.ok) {
        setError(transcriptPayload?.error?.message ?? "Failed to process transcript.");
        return;
      }

      toast.success(
        `Processed ${transcriptPayload.data.segmentCount} segments. Ready for study generation!`
      );
      router.push(`/lectures/${lectureId}`);
      router.refresh();
    } catch {
      setError("Unexpected error while importing lecture.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      {error && (
        <Alert variant="danger">
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      )}

      {/* Step 1: Optional YouTube URL */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Youtube className="h-5 w-5 text-[#A3E635]" />
            1. YouTube Lecture Link (Optional)
          </CardTitle>
          <CardDescription>
            Paste a YouTube lecture URL to attach video metadata, thumbnail, and duration.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex flex-col gap-2 sm:flex-row">
            <Input
              value={youtubeUrl}
              onChange={(e) => setYoutubeUrl(e.target.value)}
              placeholder="https://www.youtube.com/watch?v=..."
              disabled={fetchingMeta || submitting}
            />
            <Button
              type="button"
              variant="secondary"
              onClick={handleFetchMetadata}
              disabled={!youtubeUrl.trim() || fetchingMeta || submitting}
            >
              {fetchingMeta ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Fetching...
                </>
              ) : (
                "Fetch Metadata"
              )}
            </Button>
          </div>

          {preview && (
            <div className="space-y-3 rounded-xl border border-[#27272A] bg-[#18181B] p-4">
              <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={preview.thumbnailUrl}
                  alt={preview.title}
                  className="h-20 w-36 rounded-lg border border-[#27272A] object-cover"
                />
                <div className="min-w-0 space-y-1">
                  <p className="truncate text-sm font-semibold text-[#FAFAFA]">{preview.title}</p>
                  <p className="text-xs text-[#A1A1AA]">
                    {preview.channelName ?? "YouTube Channel"} •{" "}
                    {formatDuration(preview.durationSeconds)}
                  </p>
                </div>
              </div>
              <Alert>
                <Info className="h-4 w-4 text-[#A3E635]" />
                <AlertTitle>Caption Policy Notice</AlertTitle>
                <AlertDescription>{preview.captionNote}</AlertDescription>
              </Alert>
            </div>
          )}

          <div className="space-y-1.5">
            <label htmlFor="lectureTitle" className="text-xs font-medium text-[#A1A1AA]">
              Lecture Title
            </label>
            <Input
              id="lectureTitle"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. MIT 6.006 — Binary Search & Trees"
              disabled={submitting}
            />
          </div>
        </CardContent>
      </Card>

      {/* Step 2: Transcript Upload or Pasted Notes */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <FileText className="h-5 w-5 text-[#A3E635]" />
            2. Transcript or Lecture Notes
          </CardTitle>
          <CardDescription>
            Upload a .txt, .srt, or .vtt transcript (max 5 MB) or paste raw notes directly.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Tabs
            value={inputMode}
            onValueChange={(v) => setInputMode(v as "file" | "notes")}
          >
            <TabsList>
              <TabsTrigger value="file">Upload Transcript (.txt / .srt / .vtt)</TabsTrigger>
              <TabsTrigger value="notes">Paste Notes / Transcript</TabsTrigger>
            </TabsList>

            <TabsContent value="file" className="space-y-3">
              <label className="flex cursor-pointer flex-col items-center justify-center rounded-xl border border-dashed border-[#27272A] bg-[#18181B]/50 p-8 text-center transition hover:border-[#A3E635]/60">
                <Upload className="mb-2 h-6 w-6 text-[#A3E635]" />
                <span className="text-sm font-medium text-[#FAFAFA]">
                  {selectedFile ? selectedFile.name : "Choose a .txt, .srt, or .vtt file"}
                </span>
                <span className="mt-1 text-xs text-[#A1A1AA]">
                  UTF-8 text up to 5 MB • Preserves timestamps &amp; speaker tags
                </span>
                <input
                  type="file"
                  accept=".txt,.srt,.vtt,text/plain,text/vtt"
                  onChange={handleFileChange}
                  className="hidden"
                  disabled={submitting}
                />
              </label>
              {selectedFile && (
                <Badge variant="accent">
                  Ready: {selectedFile.name} ({Math.ceil(selectedFile.size / 1024)} KB)
                </Badge>
              )}
            </TabsContent>

            <TabsContent value="notes" className="space-y-2">
              <Textarea
                rows={8}
                value={pastedNotes}
                onChange={(e) => setPastedNotes(e.target.value)}
                placeholder="Paste your lecture transcript or study notes here (minimum 50 characters)..."
                disabled={submitting}
              />
              <p className="font-mono text-xs text-[#A1A1AA]">
                {pastedNotes.trim().length} / 250,000 characters
              </p>
            </TabsContent>
          </Tabs>
        </CardContent>
      </Card>

      <div className="flex justify-end">
        <Button type="submit" size="lg" disabled={submitting}>
          {submitting ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" />
              Processing Transcript...
            </>
          ) : (
            "Import & Process Lecture"
          )}
        </Button>
      </div>
    </form>
  );
}
