"use client";

import { BookOpen } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { formatTimestamp } from "@/lib/transcripts/timestamps";

export interface NotesTopicItem {
  title: string;
  explanation: string;
  definitions: Array<{ term: string; definition: string }>;
  examples: string[];
  formulas: string[];
  importantPoints: string[];
  commonMistakes: string[];
  supplementaryExplanation: string | null;
  sourceReferences: Array<{
    segmentIndex: number;
    timestampSeconds: number | null;
    quoteSnippet: string;
  }>;
}

export interface LearningNotesRecord {
  id: string;
  detailed_summary: string;
  short_summary: string[];
  topics: NotesTopicItem[];
  model_used: string;
  created_at: string;
}

export function NotesViewer({ notes }: { notes: LearningNotesRecord | null }) {
  if (!notes) {
    return (
      <EmptyState
        icon={BookOpen}
        title="Structured notes not generated yet"
        description="Click 'Generate Notes' above to produce topic-wise definitions, examples, and takeaways."
      />
    );
  }

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <CardTitle>Lecture Overview &amp; Table of Contents</CardTitle>
            <Badge variant="outline" className="font-mono text-[11px]">
              {notes.model_used}
            </Badge>
          </div>
        </CardHeader>
        <CardContent className="space-y-4">
          <p className="text-sm leading-relaxed text-[#FAFAFA]">{notes.detailed_summary}</p>
          <div className="flex flex-wrap gap-2">
            {notes.topics.map((topic, idx) => (
              <a
                key={idx}
                href={`#note-topic-${idx}`}
                className="rounded-md border border-[#27272A] bg-[#18181B] px-2.5 py-1 text-xs text-[#A3E635] hover:bg-[#27272A]"
              >
                {idx + 1}. {topic.title}
              </a>
            ))}
          </div>
        </CardContent>
      </Card>

      {notes.topics.map((topic, idx) => (
        <Card key={idx} id={`note-topic-${idx}`}>
          <CardHeader>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <CardTitle className="text-base text-[#A3E635]">
                {idx + 1}. {topic.title}
              </CardTitle>
              <div className="flex flex-wrap gap-1.5">
                {topic.sourceReferences.map((ref) => (
                  <Badge key={ref.segmentIndex} variant="outline" className="font-mono text-[11px]">
                    {ref.timestampSeconds !== null
                      ? formatTimestamp(ref.timestampSeconds)
                      : `seg:${ref.segmentIndex}`}
                  </Badge>
                ))}
              </div>
            </div>
          </CardHeader>
          <CardContent className="space-y-4 text-sm">
            <p className="leading-relaxed text-[#FAFAFA]">{topic.explanation}</p>

            {topic.definitions.length > 0 && (
              <div className="space-y-1.5 rounded-lg border border-[#27272A] bg-[#18181B]/60 p-3">
                <p className="text-xs font-semibold uppercase tracking-wider text-[#A1A1AA]">
                  Definitions
                </p>
                {topic.definitions.map((d, i) => (
                  <div key={i}>
                    <span className="font-semibold text-[#FAFAFA]">{d.term}: </span>
                    <span className="text-[#A1A1AA]">{d.definition}</span>
                  </div>
                ))}
              </div>
            )}

            {topic.formulas.length > 0 && (
              <div className="space-y-1 font-mono text-xs text-[#A3E635]">
                {topic.formulas.map((f, i) => (
                  <div key={i} className="rounded bg-[#18181B] px-3 py-1.5">
                    {f}
                  </div>
                ))}
              </div>
            )}

            {topic.examples.length > 0 && (
              <div>
                <p className="mb-1 text-xs font-semibold uppercase tracking-wider text-[#A1A1AA]">
                  Examples from Lecture
                </p>
                <ul className="list-disc space-y-1 pl-4 text-[#A1A1AA]">
                  {topic.examples.map((ex, i) => (
                    <li key={i}>{ex}</li>
                  ))}
                </ul>
              </div>
            )}

            {topic.importantPoints.length > 0 && (
              <div>
                <p className="mb-1 text-xs font-semibold uppercase tracking-wider text-[#A1A1AA]">
                  Important Points
                </p>
                <ul className="list-disc space-y-1 pl-4 text-[#FAFAFA]">
                  {topic.importantPoints.map((pt, i) => (
                    <li key={i}>{pt}</li>
                  ))}
                </ul>
              </div>
            )}

            {topic.commonMistakes.length > 0 && (
              <div className="rounded-lg border border-[#F59E0B]/30 bg-[#F59E0B]/10 p-3 text-xs text-[#F59E0B]">
                <p className="mb-1 font-semibold">Common Mistakes Noted:</p>
                <ul className="list-disc space-y-1 pl-4">
                  {topic.commonMistakes.map((m, i) => (
                    <li key={i}>{m}</li>
                  ))}
                </ul>
              </div>
            )}

            {topic.supplementaryExplanation && (
              <div className="rounded-lg border border-[#27272A] bg-[#18181B] p-3 text-xs text-[#A1A1AA]">
                <span className="font-semibold text-[#FAFAFA]">
                  [Supplementary Explanation — Beyond Lecture]:{" "}
                </span>
                {topic.supplementaryExplanation}
              </div>
            )}
          </CardContent>
        </Card>
      ))}
    </div>
  );
}
