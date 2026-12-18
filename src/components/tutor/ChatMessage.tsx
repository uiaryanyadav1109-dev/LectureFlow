"use client";

import * as React from "react";
import { BookmarkPlus, Brain, User } from "lucide-react";
import { SourceReferences } from "@/components/tutor/SourceReferences";
import { Button } from "@/components/ui/button";
import type { VerifiedTutorSource } from "@/lib/tutor/tutor-schemas";

function renderSafeMarkdownBlocks(content: string): React.ReactNode[] {
  const parts = content.split(/(```[\s\S]*?```)/g);
  return parts.map((part, idx) => {
    if (part.startsWith("```") && part.endsWith("```")) {
      const code = part.replace(/^```[^\n]*\n?/, "").replace(/```$/, "");
      return (
        <pre
          key={idx}
          className="my-2 overflow-x-auto rounded-lg border border-[#27272A] bg-[#09090B] p-3 font-mono text-xs text-[#A3E635]"
        >
          <code>{code}</code>
        </pre>
      );
    }

    return (
      <div key={idx} className="space-y-1.5 whitespace-pre-wrap">
        {part.split("\n").map((line, lIdx) => {
          if (line.startsWith("### ")) {
            return (
              <h4 key={lIdx} className="pt-1 text-sm font-semibold text-[#A3E635]">
                {line.slice(4)}
              </h4>
            );
          }
          if (line.startsWith("## ")) {
            return (
              <h3 key={lIdx} className="pt-1 text-base font-semibold text-[#FAFAFA]">
                {line.slice(3)}
              </h3>
            );
          }
          return (
            <p key={lIdx} className="text-sm leading-relaxed">
              {line}
            </p>
          );
        })}
      </div>
    );
  });
}

export interface TutorMessageItem {
  id: string;
  role: "user" | "assistant";
  content: string;
  sources?: VerifiedTutorSource[];
}

export function ChatMessage({
  message,
  onSaveFeedback,
}: {
  message: TutorMessageItem;
  onSaveFeedback?: (kind: "preference" | "goal" | "struggle", text: string) => void;
}) {
  const isUser = message.role === "user";

  return (
    <div className={`flex gap-3 ${isUser ? "justify-end" : "justify-start"}`}>
      {!isUser && (
        <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#A3E635] text-[#09090B]">
          <Brain className="h-4 w-4" />
        </div>
      )}

      <div
        className={`max-w-[85%] rounded-xl border p-4 ${
          isUser
            ? "border-[#A3E635]/30 bg-[#18181B] text-[#FAFAFA]"
            : "border-[#27272A] bg-[#111114] text-[#FAFAFA]"
        }`}
      >
        {renderSafeMarkdownBlocks(message.content)}
        {!isUser && message.sources && <SourceReferences sources={message.sources} />}
        {isUser && onSaveFeedback && (
          <div className="mt-2 flex flex-wrap gap-1.5 border-t border-[#27272A] pt-2">
            <Button
              type="button"
              variant="ghost"
              size="sm"
              className="h-6 px-2 text-[11px] text-[#A1A1AA]"
              onClick={() => onSaveFeedback("goal", message.content.slice(0, 200))}
            >
              <BookmarkPlus className="h-3 w-3" />
              Save as Goal
            </Button>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              className="h-6 px-2 text-[11px] text-[#A1A1AA]"
              onClick={() => onSaveFeedback("struggle", message.content.slice(0, 200))}
            >
              Note Struggle
            </Button>
          </div>
        )}
      </div>

      {isUser && (
        <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-[#27272A] bg-[#18181B] text-[#FAFAFA]">
          <User className="h-4 w-4" />
        </div>
      )}
    </div>
  );
}
