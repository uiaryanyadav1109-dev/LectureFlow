"use client";

import * as React from "react";
import { Send, Square } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { MAX_TUTOR_MESSAGE_CHARS } from "@/lib/tutor/tutor-config";

export function ChatInput({
  value,
  onChange,
  onSend,
  onStop,
  streaming,
  disabled,
}: {
  value: string;
  onChange: (val: string) => void;
  onSend: () => void;
  onStop: () => void;
  streaming: boolean;
  disabled?: boolean;
}) {
  function handleKeyDown(e: React.KeyboardEvent<HTMLTextAreaElement>) {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      if (!streaming && value.trim()) {
        onSend();
      }
    }
  }

  return (
    <div className="space-y-1.5">
      <div className="flex items-end gap-2">
        <Textarea
          value={value}
          onChange={(e) => onChange(e.target.value)}
          onKeyDown={handleKeyDown}
          rows={2}
          maxLength={MAX_TUTOR_MESSAGE_CHARS}
          disabled={disabled || streaming}
          placeholder="Ask about this lecture, request an example, or say 'test my understanding' (Enter to send, Shift+Enter for newline)..."
          aria-label="Tutor message input"
        />
        {streaming ? (
          <Button type="button" variant="destructive" onClick={onStop} aria-label="Stop generation">
            <Square className="h-4 w-4" />
            Stop
          </Button>
        ) : (
          <Button
            type="button"
            disabled={disabled || !value.trim()}
            onClick={onSend}
            aria-label="Send message"
          >
            <Send className="h-4 w-4" />
            Send
          </Button>
        )}
      </div>
      <div className="flex justify-between text-[11px] text-[#A1A1AA]">
        <span>Grounded in your lecture segments &amp; Geniffy memory</span>
        <span className="font-mono">
          {value.length} / {MAX_TUTOR_MESSAGE_CHARS}
        </span>
      </div>
    </div>
  );
}
