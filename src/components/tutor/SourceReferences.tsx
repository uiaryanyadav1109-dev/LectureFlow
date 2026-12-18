import { BookOpen } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { formatTimestamp } from "@/lib/transcripts/timestamps";
import type { VerifiedTutorSource } from "@/lib/tutor/tutor-schemas";

export function SourceReferences({ sources }: { sources: VerifiedTutorSource[] }) {
  if (!sources || sources.length === 0) return null;

  return (
    <div className="mt-3 space-y-1.5 border-t border-[#27272A] pt-2.5">
      <div className="flex items-center gap-1.5 text-[11px] font-medium text-[#A1A1AA]">
        <BookOpen className="h-3 w-3 text-[#A3E635]" />
        <span>Verified Lecture Sources</span>
      </div>
      <div className="flex flex-wrap gap-1.5">
        {sources.map((src) => {
          const ts = formatTimestamp(src.timestamp_seconds);
          return (
            <div
              key={`${src.segment_id}-${src.segment_index}`}
              className="rounded-md border border-[#27272A] bg-[#09090B] px-2.5 py-1.5 text-xs"
            >
              <div className="flex items-center gap-1.5">
                <Badge variant="accent" className="font-mono text-[10px]">
                  {ts ? ts : `seg:${src.segment_index}`}
                </Badge>
                <span className="truncate font-medium text-[#FAFAFA]">{src.lecture_title}</span>
              </div>
              <p className="mt-1 line-clamp-2 text-[11px] text-[#A1A1AA]">{src.excerpt}</p>
            </div>
          );
        })}
      </div>
    </div>
  );
}
