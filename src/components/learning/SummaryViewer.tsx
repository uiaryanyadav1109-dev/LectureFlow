"use client";

import * as React from "react";
import { FileText } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { formatTimestamp } from "@/lib/transcripts/timestamps";

export interface SummaryRecord {
  id: string;
  summary_length: "short" | "detailed";
  main_topic: string;
  overview: string;
  sections: Array<{
    heading: string;
    summary: string;
    subtopics?: string[];
    examplesFromLecture?: string[];
    conceptRelationships?: string | null;
    supplementaryContext?: string | null;
    sourceReferences?: Array<{
      segmentIndex: number;
      timestampSeconds: number | null;
      quoteSnippet: string;
    }>;
  }>;
  key_takeaways: string[];
  terminology: Array<{ term: string; meaning: string }>;
  source_references: Array<{
    segmentIndex: number;
    timestampSeconds: number | null;
    quoteSnippet: string;
  }>;
  uncovered_note: string | null;
  model_used: string;
  updated_at: string;
}

function SummaryPanel({ record }: { record: SummaryRecord | null }) {
  if (!record) {
    return (
      <EmptyState
        icon={FileText}
        title="Summary not generated yet"
        description="Use the generation controls above to create a grounded summary for this lecture."
      />
    );
  }

  return (
    <div className="space-y-4">
      <Card>
        <CardHeader>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <CardTitle>{record.main_topic}</CardTitle>
            <span className="font-mono text-xs text-[#A1A1AA]">
              Generated {new Date(record.updated_at).toLocaleString()}
            </span>
          </div>
        </CardHeader>
        <CardContent className="space-y-4">
          <p className="text-sm leading-relaxed text-[#FAFAFA]">{record.overview}</p>

          {record.uncovered_note && (
            <div className="rounded-lg border border-[#F59E0B]/30 bg-[#F59E0B]/10 p-3 text-xs text-[#F59E0B]">
              {record.uncovered_note}
            </div>
          )}

          {record.source_references.length > 0 && (
            <div className="flex flex-wrap gap-1.5">
              {record.source_references.map((ref) => (
                <Badge key={ref.segmentIndex} variant="outline" className="font-mono text-[11px]">
                  seg:{ref.segmentIndex}
                  {ref.timestampSeconds !== null
                    ? ` @ ${formatTimestamp(ref.timestampSeconds)}`
                    : ""}
                </Badge>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      {record.sections.length > 0 && (
        <div className="space-y-3">
          {record.sections.map((sec, idx) => (
            <Card key={`${sec.heading}-${idx}`}>
              <CardHeader className="pb-2">
                <CardTitle className="text-sm text-[#A3E635]">{sec.heading}</CardTitle>
              </CardHeader>
              <CardContent className="space-y-2 text-sm text-[#FAFAFA]">
                <p className="leading-relaxed">{sec.summary}</p>
                {sec.examplesFromLecture && sec.examplesFromLecture.length > 0 && (
                  <div className="pt-1 text-xs text-[#A1A1AA]">
                    <span className="font-semibold text-[#FAFAFA]">Examples: </span>
                    {sec.examplesFromLecture.join(" • ")}
                  </div>
                )}
                {sec.supplementaryContext && (
                  <div className="rounded-md border border-[#27272A] bg-[#18181B] p-2.5 text-xs text-[#A1A1AA]">
                    <span className="font-semibold text-[#FAFAFA]">
                      [Supplementary Context]:{" "}
                    </span>
                    {sec.supplementaryContext}
                  </div>
                )}
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      <div className="grid gap-4 md:grid-cols-2">
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm">Key Takeaways</CardTitle>
          </CardHeader>
          <CardContent>
            <ul className="list-disc space-y-1.5 pl-4 text-sm text-[#A1A1AA]">
              {record.key_takeaways.map((item, i) => (
                <li key={i}>{item}</li>
              ))}
            </ul>
          </CardContent>
        </Card>

        {record.terminology.length > 0 && (
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm">Key Terminology</CardTitle>
            </CardHeader>
            <CardContent className="space-y-2 text-sm">
              {record.terminology.map((t, i) => (
                <div key={i}>
                  <span className="font-semibold text-[#FAFAFA]">{t.term}: </span>
                  <span className="text-[#A1A1AA]">{t.meaning}</span>
                </div>
              ))}
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  );
}

export function SummaryViewer({
  shortSummary,
  detailedSummary,
}: {
  shortSummary: SummaryRecord | null;
  detailedSummary: SummaryRecord | null;
}) {
  return (
    <Tabs defaultValue={shortSummary ? "short" : "detailed"}>
      <TabsList>
        <TabsTrigger value="short">Short Summary</TabsTrigger>
        <TabsTrigger value="detailed">Detailed Summary</TabsTrigger>
      </TabsList>
      <TabsContent value="short">
        <SummaryPanel record={shortSummary} />
      </TabsContent>
      <TabsContent value="detailed">
        <SummaryPanel record={detailedSummary} />
      </TabsContent>
    </Tabs>
  );
}
