import { ListTree } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { formatTimestamp } from "@/lib/transcripts/timestamps";

export interface ExtractedTopicRecord {
  id: string;
  topic_index: number;
  title: string;
  description: string;
  subtopics: string[];
  source_segment_indices: number[];
  start_seconds: number | null;
  end_seconds: number | null;
  importance_level: "high" | "medium" | "supporting";
  importance_evidence: string;
}

export function TopicsViewer({ topics }: { topics: ExtractedTopicRecord[] }) {
  if (topics.length === 0) {
    return (
      <EmptyState
        icon={ListTree}
        title="No topics extracted yet"
        description="Click 'Extract Topics' above to identify main topics, subtopics, and timestamp ranges."
      />
    );
  }

  return (
    <div className="grid gap-4 md:grid-cols-2">
      {topics.map((topic) => {
        const start = formatTimestamp(topic.start_seconds);
        const end = formatTimestamp(topic.end_seconds);

        return (
          <Card key={topic.id}>
            <CardHeader className="pb-2">
              <div className="flex items-start justify-between gap-2">
                <CardTitle className="text-base">{topic.title}</CardTitle>
                <Badge
                  variant={
                    topic.importance_level === "high"
                      ? "accent"
                      : topic.importance_level === "medium"
                        ? "outline"
                        : "default"
                  }
                >
                  {topic.importance_level}
                </Badge>
              </div>
              {start && (
                <span className="font-mono text-xs text-[#A3E635]">
                  {start}
                  {end && end !== start ? ` – ${end}` : ""}
                </span>
              )}
            </CardHeader>
            <CardContent className="space-y-3 text-sm">
              <p className="text-[#A1A1AA]">{topic.description}</p>
              {topic.subtopics.length > 0 && (
                <div className="flex flex-wrap gap-1.5">
                  {topic.subtopics.map((sub, i) => (
                    <Badge key={i} variant="outline" className="text-[11px]">
                      {sub}
                    </Badge>
                  ))}
                </div>
              )}
              <p className="text-xs text-[#A1A1AA]">
                <span className="font-semibold text-[#FAFAFA]">Evidence: </span>
                {topic.importance_evidence}
              </p>
            </CardContent>
          </Card>
        );
      })}
    </div>
  );
}
