"use client";

import { useEffect, useState } from "react";
import {
  Activity,
  Award,
  BookOpen,
  CheckCircle2,
  Flame,
  Layers,
  Play,
  Square,
  Timer,
} from "lucide-react";
import { toast } from "sonner";
import { AnalyticsCharts } from "@/components/analytics/AnalyticsCharts";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { PageHeader } from "@/components/ui/page-header";
import type { DateRangeFilter, TopicPerformanceState } from "@/lib/analytics/metrics";

export interface ActiveStudySessionDto {
  id: string;
  subject_name: string | null;
  topic_name: string | null;
  session_type: "reading" | "flashcards" | "quiz" | "tutor" | "revision";
  started_at: string;
}

export interface AnalyticsDashboardDto {
  range: DateRangeFilter;
  timeZone: string;
  activeSession: ActiveStudySessionDto | null;
  overview: {
    lecturesProcessed: number;
    totalStudySessions: number;
    actualStudyMinutes: number;
    totalNotes: number;
    flashcardsReviewed: number;
    flashcardsDue: number;
    totalFlashcards: number;
    quizAttempts: number;
    averageQuizScore: number | null;
    completedRevisionTasks: number;
    pendingRevisionTasks: number;
    currentStreak: number;
    longestStreak: number;
  };
  studyTrend: Array<{ date: string; minutes: number }>;
  quizTrend: Array<{ date: string; score: number }>;
  flashcardDistribution: Array<{ rating: string; count: number }>;
  topicMastery: Array<{
    topic: string;
    state: TopicPerformanceState;
    averageScore: number | null;
    rationale: string;
  }>;
}

const RANGE_OPTIONS: Array<{ value: DateRangeFilter; label: string }> = [
  { value: "7d", label: "Last 7 days" },
  { value: "30d", label: "Last 30 days" },
  { value: "90d", label: "Last 90 days" },
  { value: "all", label: "All time" },
];

function masteryBadge(state: TopicPerformanceState) {
  switch (state) {
    case "strong_performance":
      return { label: "Strong performance", variant: "success" as const };
    case "improving":
      return { label: "Improving", variant: "default" as const };
    case "needs_practice":
      return { label: "Needs practice", variant: "destructive" as const };
    default:
      return { label: "Insufficient data", variant: "secondary" as const };
  }
}

export function AnalyticsClient({
  initialData,
}: {
  initialData: AnalyticsDashboardDto;
}) {
  const [data, setData] = useState<AnalyticsDashboardDto>(initialData);
  const [loadingRange, setLoadingRange] = useState(false);

  // Study Session Tracker state
  const [subjectName, setSubjectName] = useState("");
  const [topicName, setTopicName] = useState("");
  const [sessionType, setSessionType] = useState<
    "reading" | "flashcards" | "quiz" | "tutor" | "revision"
  >("revision");
  const [sessionNotes, setSessionNotes] = useState("");
  const [sessionBusy, setSessionBusy] = useState(false);
  const [elapsedSeconds, setElapsedSeconds] = useState<number>(0);

  useEffect(() => {
    const active = data.activeSession;
    if (!active) return;

    const startedMs = Date.parse(active.started_at);
    const interval = window.setInterval(() => {
      const diff = Math.max(0, Math.floor((Date.now() - startedMs) / 1000));
      setElapsedSeconds(diff);
    }, 1000);

    return () => window.clearInterval(interval);
  }, [data.activeSession]);

  async function fetchRange(nextRange: DateRangeFilter) {
    setLoadingRange(true);
    try {
      const tz = Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC";
      const res = await fetch(
        `/api/analytics?range=${encodeURIComponent(nextRange)}&tz=${encodeURIComponent(tz)}`,
        { cache: "no-store" }
      );
      const json = await res.json();
      if (!res.ok) {
        toast.error(json.error?.message ?? "Unable to load analytics.");
        return;
      }
      setData(json.data);
    } catch {
      toast.error("Failed to refresh analytics.");
    } finally {
      setLoadingRange(false);
    }
  }

  async function handleStartSession(e: React.FormEvent) {
    e.preventDefault();
    setSessionBusy(true);
    try {
      const res = await fetch("/api/study-sessions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          subjectName: subjectName.trim() || undefined,
          topicName: topicName.trim() || undefined,
          sessionType,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        toast.error(json.error?.message ?? "Unable to start study session.");
        return;
      }
      setElapsedSeconds(0);
      toast.success("Study session started.");
      await fetchRange(data.range);
    } catch {
      toast.error("Failed to start study session.");
    } finally {
      setSessionBusy(false);
    }
  }

  async function handleEndSession(status: "completed" | "interrupted") {
    if (!data.activeSession) return;
    setSessionBusy(true);
    try {
      const res = await fetch(`/api/study-sessions/${data.activeSession.id}/end`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          status,
          notes: sessionNotes.trim() || undefined,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        toast.error(json.error?.message ?? "Unable to end study session.");
        return;
      }
      setSessionNotes("");
      setElapsedSeconds(0);
      toast.success("Study session recorded.");
      await fetchRange(data.range);
    } catch {
      toast.error("Failed to end study session.");
    } finally {
      setSessionBusy(false);
    }
  }

  const formattedTimer = `${String(Math.floor(elapsedSeconds / 60)).padStart(2, "0")}:${String(
    elapsedSeconds % 60
  ).padStart(2, "0")}`;

  const m = data.overview;

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <PageHeader
        title="Learning Analytics"
        description="Verified activity metrics computed strictly from your recorded study sessions, submitted quizzes, and flashcard reviews."
        breadcrumbs={[{ label: "Overview", href: "/dashboard" }, { label: "Learning Analytics" }]}
        actions={
          <div className="flex flex-wrap gap-2">
            {RANGE_OPTIONS.map((opt) => (
              <Button
                key={opt.value}
                size="sm"
                variant={data.range === opt.value ? "default" : "outline"}
                disabled={loadingRange}
                onClick={() => fetchRange(opt.value)}
              >
                {opt.label}
              </Button>
            ))}
          </div>
        }
      />

      {/* Explicit Study Session Tracker */}
      <Card className="border-[#27272A] bg-[#111114]">
        <CardHeader className="pb-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Timer className="h-4 w-4 text-[#A3E635]" />
              <CardTitle className="text-base">Study Session Tracker</CardTitle>
            </div>
            {data.activeSession && (
              <Badge variant="success">Active · {formattedTimer}</Badge>
            )}
          </div>
          <CardDescription>
            Actual study time is recorded from explicit start/end sessions — idle browser time is
            never counted automatically.
          </CardDescription>
        </CardHeader>
        <CardContent>
          {data.activeSession ? (
            <div className="flex flex-wrap items-end justify-between gap-4">
              <div className="space-y-1 text-sm">
                <p className="text-[#FAFAFA]">
                  Session Type:{" "}
                  <span className="font-medium capitalize">{data.activeSession.session_type}</span>
                  {data.activeSession.subject_name
                    ? ` · ${data.activeSession.subject_name}`
                    : ""}
                  {data.activeSession.topic_name ? ` (${data.activeSession.topic_name})` : ""}
                </p>
                <Input
                  value={sessionNotes}
                  onChange={(e) => setSessionNotes(e.target.value)}
                  placeholder="Optional session notes..."
                  className="max-w-md"
                />
              </div>
              <div className="flex gap-2">
                <Button
                  disabled={sessionBusy}
                  onClick={() => handleEndSession("completed")}
                >
                  <Square className="h-4 w-4" />
                  End &amp; Save Session
                </Button>
              </div>
            </div>
          ) : (
            <form onSubmit={handleStartSession} className="flex flex-wrap items-end gap-3">
              <div className="space-y-1">
                <label className="text-xs text-[#A1A1AA]">Subject (optional)</label>
                <Input
                  value={subjectName}
                  onChange={(e) => setSubjectName(e.target.value)}
                  placeholder="e.g., Algorithms"
                  className="w-44"
                />
              </div>
              <div className="space-y-1">
                <label className="text-xs text-[#A1A1AA]">Topic (optional)</label>
                <Input
                  value={topicName}
                  onChange={(e) => setTopicName(e.target.value)}
                  placeholder="e.g., Binary Search"
                  className="w-44"
                />
              </div>
              <div className="space-y-1">
                <label className="text-xs text-[#A1A1AA]">Session Type</label>
                <select
                  value={sessionType}
                  onChange={(e) =>
                    setSessionType(
                      e.target.value as
                        | "reading"
                        | "flashcards"
                        | "quiz"
                        | "tutor"
                        | "revision"
                    )
                  }
                  className="h-9 rounded-md border border-[#27272A] bg-[#18181B] px-3 text-sm text-[#FAFAFA]"
                >
                  <option value="revision">Revision</option>
                  <option value="reading">Reading Notes</option>
                  <option value="flashcards">Flashcards</option>
                  <option value="quiz">Quiz Practice</option>
                  <option value="tutor">AI Tutor</option>
                </select>
              </div>
              <Button type="submit" disabled={sessionBusy}>
                <Play className="h-4 w-4" />
                Start Study Session
              </Button>
            </form>
          )}
        </CardContent>
      </Card>

      {/* Core Metrics Grid */}
      <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardHeader className="pb-2">
            <div className="flex items-center justify-between">
              <CardTitle className="text-xs font-medium uppercase tracking-wider text-[#A1A1AA]">
                Actual Study Time
              </CardTitle>
              <Timer className="h-4 w-4 text-[#A3E635]" />
            </div>
          </CardHeader>
          <CardContent>
            <p className="text-2xl font-semibold text-[#FAFAFA]">{m.actualStudyMinutes} min</p>
            <p className="text-xs text-[#A1A1AA]">{m.totalStudySessions} recorded sessions</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <div className="flex items-center justify-between">
              <CardTitle className="text-xs font-medium uppercase tracking-wider text-[#A1A1AA]">
                Study Streaks
              </CardTitle>
              <Flame className="h-4 w-4 text-[#F59E0B]" />
            </div>
          </CardHeader>
          <CardContent>
            <p className="text-2xl font-semibold text-[#FAFAFA]">{m.currentStreak} days</p>
            <p className="text-xs text-[#A1A1AA]">
              Longest: {m.longestStreak} days (based on verified study, quiz, or review days)
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <div className="flex items-center justify-between">
              <CardTitle className="text-xs font-medium uppercase tracking-wider text-[#A1A1AA]">
                Quiz Performance
              </CardTitle>
              <Award className="h-4 w-4 text-[#A3E635]" />
            </div>
          </CardHeader>
          <CardContent>
            <p className="text-2xl font-semibold text-[#FAFAFA]">
              {m.averageQuizScore !== null ? `${m.averageQuizScore}%` : "No quizzes"}
            </p>
            <p className="text-xs text-[#A1A1AA]">{m.quizAttempts} submitted attempts</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <div className="flex items-center justify-between">
              <CardTitle className="text-xs font-medium uppercase tracking-wider text-[#A1A1AA]">
                Flashcards
              </CardTitle>
              <Layers className="h-4 w-4 text-[#A3E635]" />
            </div>
          </CardHeader>
          <CardContent>
            <p className="text-2xl font-semibold text-[#FAFAFA]">{m.flashcardsDue} due</p>
            <p className="text-xs text-[#A1A1AA]">
              {m.flashcardsReviewed} reviews · {m.totalFlashcards} total cards
            </p>
          </CardContent>
        </Card>
      </section>

      {/* Secondary Activity Counts */}
      <section className="grid gap-4 sm:grid-cols-3">
        <Card>
          <CardContent className="flex items-center justify-between pt-6">
            <div>
              <p className="text-xs uppercase tracking-wider text-[#A1A1AA]">
                Lectures Processed
              </p>
              <p className="text-xl font-semibold text-[#FAFAFA]">{m.lecturesProcessed}</p>
            </div>
            <BookOpen className="h-5 w-5 text-[#A1A1AA]" />
          </CardContent>
        </Card>
        <Card>
          <CardContent className="flex items-center justify-between pt-6">
            <div>
              <p className="text-xs uppercase tracking-wider text-[#A1A1AA]">Notes Created</p>
              <p className="text-xl font-semibold text-[#FAFAFA]">{m.totalNotes}</p>
            </div>
            <Activity className="h-5 w-5 text-[#A1A1AA]" />
          </CardContent>
        </Card>
        <Card>
          <CardContent className="flex items-center justify-between pt-6">
            <div>
              <p className="text-xs uppercase tracking-wider text-[#A1A1AA]">Revision Tasks</p>
              <p className="text-xl font-semibold text-[#FAFAFA]">
                {m.completedRevisionTasks} done · {m.pendingRevisionTasks} pending
              </p>
            </div>
            <CheckCircle2 className="h-5 w-5 text-[#22C55E]" />
          </CardContent>
        </Card>
      </section>

      {/* Charts */}
      <AnalyticsCharts
        studyTrend={data.studyTrend}
        quizTrend={data.quizTrend}
        flashcardDistribution={data.flashcardDistribution}
      />

      {/* Transparent Topic Mastery Overview */}
      <Card>
        <CardHeader>
          <CardTitle>Topic Performance Overview</CardTitle>
          <CardDescription>
            States require multiple evidence points (quiz accuracy and flashcard recall). A single
            correct answer never marks a topic as mastered.
          </CardDescription>
        </CardHeader>
        <CardContent>
          {data.topicMastery.length === 0 ? (
            <p className="text-sm text-[#A1A1AA]">
              No topic-level quiz or flashcard evidence recorded in this date range yet.
            </p>
          ) : (
            <div className="space-y-3">
              {data.topicMastery.map((item) => {
                const badge = masteryBadge(item.state);
                return (
                  <div
                    key={item.topic}
                    className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-[#27272A] bg-[#18181B] p-3"
                  >
                    <div className="space-y-0.5">
                      <div className="flex items-center gap-2">
                        <span className="font-medium text-[#FAFAFA]">{item.topic}</span>
                        <Badge variant={badge.variant}>{badge.label}</Badge>
                      </div>
                      <p className="text-xs text-[#A1A1AA]">{item.rationale}</p>
                    </div>
                    {item.averageScore !== null && (
                      <span className="text-sm font-semibold text-[#FAFAFA]">
                        {item.averageScore}% avg
                      </span>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
