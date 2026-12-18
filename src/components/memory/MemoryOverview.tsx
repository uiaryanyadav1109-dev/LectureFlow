"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { Brain, Search } from "lucide-react";
import { toast } from "sonner";
import { MemoryCard } from "@/components/memory/MemoryCard";
import { MemoryControls } from "@/components/memory/MemoryControls";
import { MemoryStatus } from "@/components/memory/MemoryStatus";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { Input } from "@/components/ui/input";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import type { MemoryOverviewData, NormalizedMemoryItem } from "@/lib/geniffy/types";

export function MemoryOverview({ initialData }: { initialData: MemoryOverviewData }) {
  const router = useRouter();
  const [searchResults, setSearchResults] = React.useState<NormalizedMemoryItem[] | null>(null);
  const [forgottenIds, setForgottenIds] = React.useState<number[]>([]);
  const [searchQuery, setSearchQuery] = React.useState("");
  const [searching, setSearching] = React.useState(false);

  const memories = React.useMemo(() => {
    const base = searchResults ?? initialData.memories;
    if (forgottenIds.length === 0) return base;
    const hidden = new Set(forgottenIds);
    return base.filter((m) => !hidden.has(m.id));
  }, [searchResults, initialData.memories, forgottenIds]);

  async function handleForgetItem(memoryId: number) {
    const response = await fetch("/api/memory/forget", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ memoryId }),
    });

    const payload = await response.json().catch(() => null);
    if (!response.ok) {
      toast.error(payload?.error?.message ?? "Unable to forget memory.");
      return;
    }

    setForgottenIds((prev) => [...prev, memoryId]);
    toast.success(`Forgot memory #${memoryId}`);
    router.refresh();
  }

  async function handleSearch(e: React.FormEvent) {
    e.preventDefault();
    if (!searchQuery.trim()) {
      setSearchResults(null);
      return;
    }

    setSearching(true);
    try {
      const response = await fetch("/api/memory/search", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ query: searchQuery.trim(), limit: 15 }),
      });

      const payload = await response.json().catch(() => null);
      if (!response.ok) {
        toast.error(payload?.error?.message ?? "Memory search failed.");
        return;
      }

      setSearchResults(payload?.data?.results ?? []);
    } finally {
      setSearching(false);
    }
  }

  const byCategory = (cat: string) =>
    cat === "all" ? memories : memories.filter((m) => m.category === cat);

  return (
    <div className="space-y-6">
      <MemoryStatus
        connected={initialData.connected}
        spaceId={initialData.spaceId}
        totalMemories={initialData.totalMemories}
        statusMessage={initialData.statusMessage}
      />

      <Tabs defaultValue="all">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <TabsList className="flex-wrap">
            <TabsTrigger value="all">All ({memories.length})</TabsTrigger>
            <TabsTrigger value="learning_preference">Preferences</TabsTrigger>
            <TabsTrigger value="learning_goal">Goals</TabsTrigger>
            <TabsTrigger value="topic_progress">Topic Knowledge</TabsTrigger>
            <TabsTrigger value="learning_history">History</TabsTrigger>
            <TabsTrigger value="controls">Manage &amp; Privacy</TabsTrigger>
          </TabsList>

          <form onSubmit={handleSearch} className="flex w-full gap-2 sm:w-72">
            <Input
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search memories..."
              aria-label="Search memories"
            />
            <Button
              type="submit"
              variant="secondary"
              size="icon"
              disabled={searching}
              aria-label="Search memories"
            >
              <Search className="h-4 w-4" />
            </Button>
          </form>
        </div>

        {(
          [
            "all",
            "learning_preference",
            "learning_goal",
            "topic_progress",
            "learning_history",
          ] as const
        ).map((tab) => (
          <TabsContent key={tab} value={tab} className="space-y-3">
            {byCategory(tab).length === 0 ? (
              <EmptyState
                icon={Brain}
                title="No memories in this category"
                description="Explicit preferences, goals, and verified quiz outcomes will appear here once recorded."
              />
            ) : (
              byCategory(tab).map((item) => (
                <MemoryCard key={item.id} item={item} onForget={handleForgetItem} />
              ))
            )}
          </TabsContent>
        ))}

        <TabsContent value="controls">
          <MemoryControls
            initialPreferences={initialData.preferences}
            onUpdated={() => router.refresh()}
          />
        </TabsContent>
      </Tabs>

      {initialData.recentEvents.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="text-sm">Recent Memory Operations</CardTitle>
          </CardHeader>
          <CardContent>
            <ul className="space-y-2 text-xs text-[#A1A1AA]">
              {initialData.recentEvents.map((ev) => (
                <li
                  key={ev.id}
                  className="flex flex-wrap items-center justify-between gap-2 border-b border-[#27272A] pb-2 last:border-0"
                >
                  <span>
                    <span className="font-mono text-[#FAFAFA]">{ev.operation}</span> • {ev.category}{" "}
                    ({ev.source})
                  </span>
                  <span className="font-mono">
                    {ev.status} • {new Date(ev.createdAt).toLocaleString()}
                  </span>
                </li>
              ))}
            </ul>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
