"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { BookOpen, FileText, ListTree, Loader2, RefreshCw, Sparkles } from "lucide-react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

export interface GenerationJobRecord {
  id: string;
  generation_type: "short_summary" | "detailed_summary" | "notes" | "topics";
  status: "pending" | "processing" | "completed" | "failed" | "cancelled";
  model_used: string | null;
  personalization_used: boolean;
  error_message: string | null;
  created_at: string;
}

interface GenerationControlsProps {
  lectureId: string;
  hasTranscript: boolean;
  jobs: GenerationJobRecord[];
  onGenerated: () => void;
}

export function GenerationControls({
  lectureId,
  hasTranscript,
  jobs,
  onGenerated,
}: GenerationControlsProps) {
  const router = useRouter();
  const [activeType, setActiveType] = React.useState<string | null>(null);

  async function triggerGeneration(
    endpoint: string,
    body: Record<string, unknown> | undefined,
    typeKey: string,
    label: string
  ) {
    setActiveType(typeKey);
    try {
      const res = await fetch(`/api/lectures/${lectureId}/generate/${endpoint}`, {
        method: "POST",
        headers: body ? { "Content-Type": "application/json" } : undefined,
        body: body ? JSON.stringify(body) : undefined,
      });

      const payload = await res.json().catch(() => null);
      if (!res.ok) {
        toast.error(payload?.error?.message ?? `Failed to generate ${label}.`);
        return;
      }

      const personalNote = payload?.data?.personalizationUsed
        ? " (personalized with Geniffy)"
        : "";
      toast.success(`${label} generated${personalNote}`);
      onGenerated();
      router.refresh();
    } catch {
      toast.error(`Network error while generating ${label}.`);
    } finally {
      setActiveType(null);
    }
  }

  async function retryJob(jobId: string) {
    setActiveType(jobId);
    try {
      const res = await fetch(`/api/generations/${jobId}/retry`, { method: "POST" });
      const payload = await res.json().catch(() => null);
      if (!res.ok) {
        toast.error(payload?.error?.message ?? "Retry failed.");
        return;
      }
      toast.success("Generation completed");
      onGenerated();
      router.refresh();
    } finally {
      setActiveType(null);
    }
  }

  const latestFailed = jobs.find((j) => j.status === "failed");

  return (
    <Card>
      <CardHeader className="pb-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <CardTitle className="flex items-center gap-2 text-base">
              <Sparkles className="h-4 w-4 text-[#A3E635]" />
              AI Study Generation
            </CardTitle>
            <CardDescription>
              Generate source-grounded summaries, structured notes, and topic maps.
            </CardDescription>
          </div>
          {jobs[0]?.model_used && (
            <Badge variant="outline" className="font-mono text-[11px]">
              Model: {jobs[0].model_used}
            </Badge>
          )}
        </div>
      </CardHeader>
      <CardContent className="space-y-3">
        <div className="flex flex-wrap gap-2">
          <Button
            size="sm"
            variant="secondary"
            disabled={!hasTranscript || activeType !== null}
            onClick={() =>
              triggerGeneration("summary", { length: "short" }, "short_summary", "Short Summary")
            }
          >
            {activeType === "short_summary" ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <FileText className="h-3.5 w-3.5" />
            )}
            Short Summary
          </Button>

          <Button
            size="sm"
            variant="secondary"
            disabled={!hasTranscript || activeType !== null}
            onClick={() =>
              triggerGeneration(
                "summary",
                { length: "detailed" },
                "detailed_summary",
                "Detailed Summary"
              )
            }
          >
            {activeType === "detailed_summary" ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <FileText className="h-3.5 w-3.5" />
            )}
            Detailed Summary
          </Button>

          <Button
            size="sm"
            disabled={!hasTranscript || activeType !== null}
            onClick={() => triggerGeneration("notes", undefined, "notes", "Structured Notes")}
          >
            {activeType === "notes" ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <BookOpen className="h-3.5 w-3.5" />
            )}
            Generate Notes
          </Button>

          <Button
            size="sm"
            variant="outline"
            disabled={!hasTranscript || activeType !== null}
            onClick={() => triggerGeneration("topics", undefined, "topics", "Topics")}
          >
            {activeType === "topics" ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <ListTree className="h-3.5 w-3.5" />
            )}
            Extract Topics
          </Button>
        </div>

        {latestFailed && (
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-[#EF4444]/30 bg-[#EF4444]/10 px-3 py-2 text-xs text-[#EF4444]">
            <span>
              Last {latestFailed.generation_type.replace("_", " ")} failed:{" "}
              {latestFailed.error_message ?? "Unknown error"}
            </span>
            <Button
              size="sm"
              variant="outline"
              disabled={activeType !== null}
              onClick={() => retryJob(latestFailed.id)}
            >
              <RefreshCw className="h-3 w-3" />
              Retry
            </Button>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
