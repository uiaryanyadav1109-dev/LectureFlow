"use client";

import * as React from "react";
import { Loader2, Trash2 } from "lucide-react";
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
  DialogTrigger,
} from "@/components/ui/dialog";
import type { NormalizedMemoryItem } from "@/lib/geniffy/types";

interface MemoryCardProps {
  item: NormalizedMemoryItem;
  onForget: (memoryId: number) => Promise<void>;
}

const CATEGORY_LABELS: Record<string, string> = {
  learning_preference: "Preference",
  learning_goal: "Goal",
  topic_progress: "Topic Knowledge",
  learning_history: "Learning History",
  explicit_instruction: "Instruction",
  other: "General",
};

export function MemoryCard({ item, onForget }: MemoryCardProps) {
  const [open, setOpen] = React.useState(false);
  const [deleting, setDeleting] = React.useState(false);

  async function handleConfirm() {
    setDeleting(true);
    try {
      await onForget(item.id);
      setOpen(false);
    } finally {
      setDeleting(false);
    }
  }

  return (
    <Card className="bg-[#111114]">
      <CardContent className="flex flex-col gap-3 p-4 sm:flex-row sm:items-start sm:justify-between">
        <div className="space-y-2">
          <div className="flex flex-wrap items-center gap-2">
            <Badge variant="accent">
              {CATEGORY_LABELS[item.category] ?? item.category}
            </Badge>
            <Badge variant={item.sourceType === "explicit" ? "outline" : "success"}>
              {item.sourceType === "explicit"
                ? "Explicitly Provided"
                : item.sourceType === "verified_activity"
                  ? "Verified Activity"
                  : "Recorded"}
            </Badge>
            {item.topic && <Badge variant="outline">{item.topic}</Badge>}
          </div>

          <p className="text-sm leading-relaxed text-[#FAFAFA]">{item.text}</p>

          <div className="flex flex-wrap gap-3 font-mono text-[11px] text-[#A1A1AA]">
            <span>ID: {item.id}</span>
            {item.learnedAt && (
              <span>Learned: {new Date(item.learnedAt).toLocaleDateString()}</span>
            )}
          </div>
        </div>

        <Dialog open={open} onOpenChange={setOpen}>
          <DialogTrigger asChild>
            <Button
              variant="ghost"
              size="sm"
              className="shrink-0 text-[#A1A1AA] hover:text-[#EF4444]"
            >
              <Trash2 className="h-4 w-4" />
              Forget
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Forget this memory?</DialogTitle>
              <DialogDescription>
                This permanently removes memory #{item.id} from your Geniffy space. Future
                tutoring and revision plans will no longer use it.
              </DialogDescription>
            </DialogHeader>
            <DialogFooter>
              <Button variant="outline" onClick={() => setOpen(false)} disabled={deleting}>
                Cancel
              </Button>
              <Button variant="destructive" onClick={handleConfirm} disabled={deleting}>
                {deleting ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Forgetting...
                  </>
                ) : (
                  "Confirm Forget"
                )}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </CardContent>
    </Card>
  );
}
