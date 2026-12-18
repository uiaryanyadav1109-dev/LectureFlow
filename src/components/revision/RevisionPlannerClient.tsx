"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import {
  AlertTriangle,
  Calendar,
  CalendarClock,
  CheckCircle2,
  Clock,
  ExternalLink,
  ListTodo,
  Plus,
  RefreshCw,
  Settings2,
  SkipForward,
  Sparkles,
  Trash2,
} from "lucide-react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { Input } from "@/components/ui/input";
import { PageHeader } from "@/components/ui/page-header";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import type { RevisionTaskType } from "@/lib/revision/scheduler";

export interface RevisionGoalDto {
  id: string;
  subject_name: string;
  topics: Array<{ name: string; importance: "high" | "medium" | "low" }>;
  exam_date: string | null;
  target_completion_date: string | null;
  daily_study_minutes: number;
  preferred_days: number[];
  session_minutes: number;
  break_minutes: number;
  preferred_methods: RevisionTaskType[];
  timezone: string;
}

export interface RevisionTaskDto {
  id: string;
  goal_id: string | null;
  lecture_id: string | null;
  title: string;
  subject_name: string | null;
  topic_name: string | null;
  task_type: RevisionTaskType;
  reason: string;
  priority: "high" | "medium" | "low";
  scheduled_date: string;
  start_time: string | null;
  recommended_minutes: number;
  status: "pending" | "completed" | "skipped" | "dismissed";
  completed_at: string | null;
  sort_order: number;
}

export interface RevisionPlanViewDto {
  goals: RevisionGoalDto[];
  todayIso: string;
  todayTasks: RevisionTaskDto[];
  overdueTasks: RevisionTaskDto[];
  upcomingTasks: RevisionTaskDto[];
  allTasks: RevisionTaskDto[];
  remainingTodayMinutes: number;
}

const DAY_LABELS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

const TASK_TYPE_LABELS: Record<RevisionTaskType, string> = {
  review_notes: "Review Notes",
  revise_concepts: "Revise Concepts",
  review_flashcards: "Review Flashcards",
  practice_weak_topics: "Practice Weak Topic",
  attempt_quiz: "Attempt Quiz",
  ask_tutor: "Ask AI Tutor",
  overdue_revision: "Overdue Revision",
  self_assessment: "Self-Assessment",
};

const METHOD_OPTIONS: RevisionTaskType[] = [
  "review_notes",
  "revise_concepts",
  "review_flashcards",
  "practice_weak_topics",
  "attempt_quiz",
  "ask_tutor",
];

function diffIsoDays(fromIso: string, toIso: string): number {
  const fromMs = Date.parse(`${fromIso}T00:00:00Z`);
  const toMs = Date.parse(`${toIso}T00:00:00Z`);
  return Math.round((toMs - fromMs) / 86_400_000);
}

function getTaskActionHref(task: RevisionTaskDto): { href: string; label: string } {
  if (task.task_type === "review_flashcards") {
    return { href: "/flashcards", label: "Open Flashcards" };
  }
  if (task.task_type === "attempt_quiz" || task.task_type === "self_assessment") {
    return { href: "/quizzes", label: "Open Quizzes" };
  }
  if (task.task_type === "ask_tutor") {
    return { href: "/tutor", label: "Open AI Tutor" };
  }
  if (task.lecture_id) {
    return { href: `/lectures/${task.lecture_id}`, label: "Open Lecture" };
  }
  return { href: "/lectures", label: "Browse Lectures" };
}

function priorityBadgeVariant(priority: "high" | "medium" | "low") {
  if (priority === "high") return "destructive" as const;
  if (priority === "medium") return "warning" as const;
  return "secondary" as const;
}

export function RevisionPlannerClient({
  initialPlan,
}: {
  initialPlan: RevisionPlanViewDto;
}) {
  const [plan, setPlan] = useState<RevisionPlanViewDto>(initialPlan);
  const [showGoalForm, setShowGoalForm] = useState(initialPlan.goals.length === 0);
  const [savingGoal, setSavingGoal] = useState(false);
  const [generating, setGenerating] = useState(false);
  const [updatingTaskId, setUpdatingTaskId] = useState<string | null>(null);
  const [editingTaskId, setEditingTaskId] = useState<string | null>(null);
  const [editDate, setEditDate] = useState("");
  const [editMinutes, setEditMinutes] = useState(30);
  const [editPriority, setEditPriority] = useState<"high" | "medium" | "low">("medium");

  const activeGoal = plan.goals[0] ?? null;

  const [subjectName, setSubjectName] = useState(activeGoal?.subject_name ?? "");
  const [topics, setTopics] = useState<
    Array<{ name: string; importance: "high" | "medium" | "low" }>
  >(activeGoal?.topics ?? [{ name: "", importance: "high" }]);
  const [examDate, setExamDate] = useState(activeGoal?.exam_date ?? "");
  const [targetCompletionDate, setTargetCompletionDate] = useState(
    activeGoal?.target_completion_date ?? ""
  );
  const [dailyStudyMinutes, setDailyStudyMinutes] = useState(
    activeGoal?.daily_study_minutes ?? 60
  );
  const [preferredDays, setPreferredDays] = useState<number[]>(
    activeGoal?.preferred_days ?? [1, 2, 3, 4, 5]
  );
  const [sessionMinutes, setSessionMinutes] = useState(activeGoal?.session_minutes ?? 30);
  const [breakMinutes, setBreakMinutes] = useState(activeGoal?.break_minutes ?? 5);
  const [preferredMethods, setPreferredMethods] = useState<RevisionTaskType[]>(
    activeGoal?.preferred_methods ?? [
      "review_notes",
      "review_flashcards",
      "attempt_quiz",
    ]
  );
  const [timezone, setTimezone] = useState(activeGoal?.timezone ?? "UTC");

  async function refreshPlan() {
    const res = await fetch("/api/revision", { cache: "no-store" });
    if (!res.ok) return;
    const json = await res.json();
    if (json.data) setPlan(json.data);
  }

  function toggleDay(day: number) {
    setPreferredDays((prev) =>
      prev.includes(day) ? prev.filter((d) => d !== day) : [...prev, day].sort()
    );
  }

  function toggleMethod(method: RevisionTaskType) {
    setPreferredMethods((prev) =>
      prev.includes(method) ? prev.filter((m) => m !== method) : [...prev, method]
    );
  }

  async function handleSaveGoal(e: React.FormEvent) {
    e.preventDefault();
    const cleanedTopics = topics.filter((t) => t.name.trim().length > 0);
    if (!subjectName.trim() || cleanedTopics.length === 0) {
      toast.error("Provide a subject name and at least one topic.");
      return;
    }
    if (preferredDays.length === 0) {
      toast.error("Select at least one preferred study day.");
      return;
    }
    if (preferredMethods.length === 0) {
      toast.error("Select at least one preferred learning method.");
      return;
    }

    setSavingGoal(true);
    try {
      const detectedTz =
        timezone === "UTC"
          ? Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC"
          : timezone;

      const res = await fetch("/api/revision/goals", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          id: activeGoal?.id,
          subjectName: subjectName.trim(),
          topics: cleanedTopics,
          examDate: examDate || null,
          targetCompletionDate: targetCompletionDate || null,
          dailyStudyMinutes: Number(dailyStudyMinutes),
          preferredDays,
          sessionMinutes: Number(sessionMinutes),
          breakMinutes: Number(breakMinutes),
          preferredMethods,
          timezone: detectedTz,
        }),
      });

      const json = await res.json();
      if (!res.ok) {
        toast.error(json.error?.message ?? "Failed to save study goal.");
        return;
      }

      setTimezone(detectedTz);
      toast.success("Study goal saved.");
      setShowGoalForm(false);
      await refreshPlan();
    } catch {
      toast.error("Unable to save study goal.");
    } finally {
      setSavingGoal(false);
    }
  }

  async function handleGenerateSchedule(goalId?: string) {
    const targetGoalId = goalId ?? activeGoal?.id;
    if (!targetGoalId) {
      toast.error("Create a study goal first.");
      setShowGoalForm(true);
      return;
    }

    setGenerating(true);
    try {
      const res = await fetch("/api/revision/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ goalId: targetGoalId, daysToSchedule: 7 }),
      });
      const json = await res.json();
      if (!res.ok) {
        toast.error(json.error?.message ?? "Failed to generate schedule.");
        return;
      }
      toast.success(
        `Generated ${json.data.tasksCreated} revision task(s)${
          json.data.personalizationUsed ? " with Geniffy memory context" : ""
        }.`
      );
      await refreshPlan();
    } catch {
      toast.error("Unable to generate revision schedule.");
    } finally {
      setGenerating(false);
    }
  }

  async function handleTaskUpdate(
    taskId: string,
    payload: {
      status?: "pending" | "completed" | "skipped" | "dismissed";
      scheduledDate?: string;
      recommendedMinutes?: number;
      priority?: "high" | "medium" | "low";
    }
  ) {
    setUpdatingTaskId(taskId);
    try {
      const res = await fetch(`/api/revision/${taskId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const json = await res.json();
      if (!res.ok) {
        toast.error(json.error?.message ?? "Failed to update task.");
        return;
      }
      setEditingTaskId(null);
      toast.success("Revision task updated.");
      await refreshPlan();
    } catch {
      toast.error("Unable to update revision task.");
    } finally {
      setUpdatingTaskId(null);
    }
  }

  const todayCompletedCount = plan.todayTasks.filter((t) => t.status === "completed").length;
  const examCountdownDays = useMemo(() => {
    if (!activeGoal?.exam_date) return null;
    return diffIsoDays(plan.todayIso, activeGoal.exam_date);
  }, [activeGoal, plan.todayIso]);

  const nextRecommendedTask =
    plan.overdueTasks.find((t) => t.status === "pending") ??
    plan.todayTasks.find((t) => t.status === "pending") ??
    plan.upcomingTasks.find((t) => t.status === "pending") ??
    null;

  const weeklyGroups = useMemo(() => {
    const map = new Map<string, RevisionTaskDto[]>();
    for (const task of [...plan.todayTasks, ...plan.upcomingTasks]) {
      const list = map.get(task.scheduled_date) ?? [];
      list.push(task);
      map.set(task.scheduled_date, list);
    }
    return Array.from(map.entries()).sort(([a], [b]) => a.localeCompare(b));
  }, [plan.todayTasks, plan.upcomingTasks]);

  function renderTaskCard(task: RevisionTaskDto) {
    const action = getTaskActionHref(task);
    const isEditing = editingTaskId === task.id;
    const isBusy = updatingTaskId === task.id;

    return (
      <div
        key={task.id}
        className="rounded-lg border border-[#27272A] bg-[#18181B] p-4 transition-colors hover:border-[#3F3F46]"
      >
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              <h4 className="font-medium text-[#FAFAFA]">{task.title}</h4>
              <Badge variant={priorityBadgeVariant(task.priority)}>{task.priority}</Badge>
              <Badge variant="outline">{TASK_TYPE_LABELS[task.task_type]}</Badge>
              {task.status !== "pending" && (
                <Badge variant={task.status === "completed" ? "success" : "secondary"}>
                  {task.status}
                </Badge>
              )}
            </div>
            <p className="text-sm text-[#A1A1AA]">{task.reason}</p>
            <div className="flex flex-wrap items-center gap-4 pt-1 text-xs text-[#A1A1AA]">
              <span className="inline-flex items-center gap-1">
                <Calendar className="h-3.5 w-3.5" />
                {task.scheduled_date}
                {task.start_time ? ` at ${task.start_time}` : ""}
              </span>
              <span className="inline-flex items-center gap-1">
                <Clock className="h-3.5 w-3.5" />
                {task.recommended_minutes} min
              </span>
              {task.subject_name && <span>Subject: {task.subject_name}</span>}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Button variant="ghost" size="sm" asChild>
              <Link href={action.href}>
                {action.label}
                <ExternalLink className="h-3.5 w-3.5" />
              </Link>
            </Button>
            {task.status === "pending" && (
              <>
                <Button
                  size="sm"
                  disabled={isBusy}
                  onClick={() => handleTaskUpdate(task.id, { status: "completed" })}
                >
                  <CheckCircle2 className="h-4 w-4" />
                  Complete
                </Button>
                <Button
                  variant="secondary"
                  size="sm"
                  disabled={isBusy}
                  onClick={() => handleTaskUpdate(task.id, { status: "skipped" })}
                >
                  <SkipForward className="h-4 w-4" />
                  Skip
                </Button>
              </>
            )}
            <Button
              variant="outline"
              size="sm"
              onClick={() => {
                if (isEditing) {
                  setEditingTaskId(null);
                } else {
                  setEditingTaskId(task.id);
                  setEditDate(task.scheduled_date);
                  setEditMinutes(task.recommended_minutes);
                  setEditPriority(task.priority);
                }
              }}
            >
              {isEditing ? "Cancel" : "Reschedule"}
            </Button>
          </div>
        </div>

        {isEditing && (
          <div className="mt-4 flex flex-wrap items-end gap-3 border-t border-[#27272A] pt-3">
            <div className="space-y-1">
              <label className="text-xs text-[#A1A1AA]">Scheduled Date</label>
              <Input
                type="date"
                value={editDate}
                onChange={(e) => setEditDate(e.target.value)}
                className="w-40"
              />
            </div>
            <div className="space-y-1">
              <label className="text-xs text-[#A1A1AA]">Duration (min)</label>
              <Input
                type="number"
                min={5}
                max={240}
                value={editMinutes}
                onChange={(e) => setEditMinutes(Number(e.target.value))}
                className="w-28"
              />
            </div>
            <div className="space-y-1">
              <label className="text-xs text-[#A1A1AA]">Priority</label>
              <select
                value={editPriority}
                onChange={(e) => setEditPriority(e.target.value as "high" | "medium" | "low")}
                className="h-9 rounded-md border border-[#27272A] bg-[#111114] px-3 text-sm text-[#FAFAFA]"
              >
                <option value="high">High</option>
                <option value="medium">Medium</option>
                <option value="low">Low</option>
              </select>
            </div>
            <Button
              size="sm"
              disabled={isBusy}
              onClick={() =>
                handleTaskUpdate(task.id, {
                  scheduledDate: editDate,
                  recommendedMinutes: editMinutes,
                  priority: editPriority,
                })
              }
            >
              Save Changes
            </Button>
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <PageHeader
        title="Personalized Revision Planner"
        description="Deterministic, evidence-based study scheduling tailored to your deadlines, quiz results, and Geniffy memory."
        breadcrumbs={[{ label: "Overview", href: "/dashboard" }, { label: "Revision Planner" }]}
        actions={
          <div className="flex flex-wrap gap-2">
            <Button variant="outline" onClick={() => setShowGoalForm((v) => !v)}>
              <Settings2 className="h-4 w-4" />
              {showGoalForm ? "Hide Study Goal" : "Study Goal & Preferences"}
            </Button>
            <Button
              disabled={generating || !activeGoal}
              onClick={() => handleGenerateSchedule()}
            >
              <RefreshCw className={`h-4 w-4 ${generating ? "animate-spin" : ""}`} />
              {generating ? "Generating..." : "Generate Schedule"}
            </Button>
          </div>
        }
      />

      {/* Top Metrics Summary */}
      <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-xs font-medium uppercase tracking-wider text-[#A1A1AA]">
              Today&apos;s Progress
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-2xl font-semibold text-[#FAFAFA]">
              {todayCompletedCount} / {plan.todayTasks.length}
            </p>
            <p className="text-xs text-[#A1A1AA]">Tasks completed today</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-xs font-medium uppercase tracking-wider text-[#A1A1AA]">
              Remaining Today
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-2xl font-semibold text-[#A3E635]">
              {plan.remainingTodayMinutes} min
            </p>
            <p className="text-xs text-[#A1A1AA]">Estimated pending study time</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-xs font-medium uppercase tracking-wider text-[#A1A1AA]">
              Overdue Tasks
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-2xl font-semibold text-[#F59E0B]">{plan.overdueTasks.length}</p>
            <p className="text-xs text-[#A1A1AA]">Flagged for immediate catch-up</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-xs font-medium uppercase tracking-wider text-[#A1A1AA]">
              Exam Countdown
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-2xl font-semibold text-[#FAFAFA]">
              {examCountdownDays === null
                ? "Not set"
                : examCountdownDays >= 0
                  ? `${examCountdownDays} days`
                  : "Passed"}
            </p>
            <p className="text-xs text-[#A1A1AA]">
              {activeGoal?.exam_date ? `Target: ${activeGoal.exam_date}` : "Set an exam date in goal"}
            </p>
          </CardContent>
        </Card>
      </section>

      {/* Recommended Next Action */}
      {nextRecommendedTask && (
        <Card className="border-[#A3E635]/40 bg-[#111114]">
          <CardHeader className="pb-2">
            <div className="flex items-center gap-2">
              <Sparkles className="h-4 w-4 text-[#A3E635]" />
              <CardTitle className="text-base">Recommended Next Action</CardTitle>
            </div>
          </CardHeader>
          <CardContent>{renderTaskCard(nextRecommendedTask)}</CardContent>
        </Card>
      )}

      {/* Study Goal & Preferences Form */}
      {showGoalForm && (
        <Card>
          <CardHeader>
            <CardTitle>Study Goal &amp; Schedule Preferences</CardTitle>
            <CardDescription>
              Configure your subject, topics, daily capacity, and exam deadline. The scheduler
              strictly respects your capacity and preferred days.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSaveGoal} className="space-y-5">
              <div className="grid gap-4 sm:grid-cols-3">
                <div className="space-y-1.5">
                  <label className="text-sm font-medium text-[#FAFAFA]">Subject Name</label>
                  <Input
                    value={subjectName}
                    onChange={(e) => setSubjectName(e.target.value)}
                    placeholder="e.g., Data Structures & Algorithms"
                    required
                  />
                </div>
                <div className="space-y-1.5">
                  <label className="text-sm font-medium text-[#FAFAFA]">
                    Examination / Deadline Date
                  </label>
                  <Input
                    type="date"
                    value={examDate}
                    onChange={(e) => setExamDate(e.target.value)}
                  />
                </div>
                <div className="space-y-1.5">
                  <label className="text-sm font-medium text-[#FAFAFA]">
                    Target Completion Date
                  </label>
                  <Input
                    type="date"
                    value={targetCompletionDate}
                    onChange={(e) => setTargetCompletionDate(e.target.value)}
                  />
                </div>
              </div>

              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <label className="text-sm font-medium text-[#FAFAFA]">Topics to Prepare</label>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() =>
                      setTopics((prev) => [...prev, { name: "", importance: "medium" }])
                    }
                  >
                    <Plus className="h-3.5 w-3.5" />
                    Add Topic
                  </Button>
                </div>
                <div className="space-y-2">
                  {topics.map((topic, index) => (
                    <div key={index} className="flex items-center gap-2">
                      <Input
                        value={topic.name}
                        onChange={(e) =>
                          setTopics((prev) =>
                            prev.map((item, idx) =>
                              idx === index ? { ...item, name: e.target.value } : item
                            )
                          )
                        }
                        placeholder="e.g., Binary Search"
                      />
                      <select
                        value={topic.importance}
                        onChange={(e) =>
                          setTopics((prev) =>
                            prev.map((item, idx) =>
                              idx === index
                                ? {
                                    ...item,
                                    importance: e.target.value as "high" | "medium" | "low",
                                  }
                                : item
                            )
                          )
                        }
                        className="h-9 rounded-md border border-[#27272A] bg-[#111114] px-3 text-sm text-[#FAFAFA]"
                      >
                        <option value="high">High Priority</option>
                        <option value="medium">Medium Priority</option>
                        <option value="low">Low Priority</option>
                      </select>
                      {topics.length > 1 && (
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          onClick={() =>
                            setTopics((prev) => prev.filter((_, idx) => idx !== index))
                          }
                        >
                          <Trash2 className="h-4 w-4 text-[#EF4444]" />
                        </Button>
                      )}
                    </div>
                  ))}
                </div>
              </div>

              <div className="grid gap-4 sm:grid-cols-3">
                <div className="space-y-1.5">
                  <label className="text-sm font-medium text-[#FAFAFA]">
                    Daily Study Time (min)
                  </label>
                  <Input
                    type="number"
                    min={15}
                    max={480}
                    value={dailyStudyMinutes}
                    onChange={(e) => setDailyStudyMinutes(Number(e.target.value))}
                  />
                </div>
                <div className="space-y-1.5">
                  <label className="text-sm font-medium text-[#FAFAFA]">
                    Session Duration (min)
                  </label>
                  <Input
                    type="number"
                    min={10}
                    max={180}
                    value={sessionMinutes}
                    onChange={(e) => setSessionMinutes(Number(e.target.value))}
                  />
                </div>
                <div className="space-y-1.5">
                  <label className="text-sm font-medium text-[#FAFAFA]">Break Duration (min)</label>
                  <Input
                    type="number"
                    min={0}
                    max={60}
                    value={breakMinutes}
                    onChange={(e) => setBreakMinutes(Number(e.target.value))}
                  />
                </div>
              </div>

              <div className="space-y-2">
                <label className="text-sm font-medium text-[#FAFAFA]">Preferred Study Days</label>
                <div className="flex flex-wrap gap-2">
                  {DAY_LABELS.map((label, dayIdx) => {
                    const active = preferredDays.includes(dayIdx);
                    return (
                      <Button
                        key={label}
                        type="button"
                        size="sm"
                        variant={active ? "default" : "outline"}
                        onClick={() => toggleDay(dayIdx)}
                      >
                        {label}
                      </Button>
                    );
                  })}
                </div>
              </div>

              <div className="space-y-2">
                <label className="text-sm font-medium text-[#FAFAFA]">
                  Preferred Learning Methods
                </label>
                <div className="flex flex-wrap gap-2">
                  {METHOD_OPTIONS.map((method) => {
                    const active = preferredMethods.includes(method);
                    return (
                      <Button
                        key={method}
                        type="button"
                        size="sm"
                        variant={active ? "default" : "outline"}
                        onClick={() => toggleMethod(method)}
                      >
                        {TASK_TYPE_LABELS[method]}
                      </Button>
                    );
                  })}
                </div>
              </div>

              <div className="flex justify-end gap-2">
                <Button type="submit" disabled={savingGoal}>
                  {savingGoal ? "Saving..." : "Save Goal & Preferences"}
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      )}

      {/* Main Planner Views */}
      {!activeGoal ? (
        <EmptyState
          icon={CalendarClock}
          title="No study goal configured yet"
          description="Set your subject, topics, daily study capacity, and optional exam date above to generate a personalized revision schedule."
          action={
            <Button onClick={() => setShowGoalForm(true)}>Create Study Goal</Button>
          }
        />
      ) : (
        <Tabs defaultValue="today" className="space-y-4">
          <TabsList>
            <TabsTrigger value="today">Today ({plan.todayTasks.length})</TabsTrigger>
            <TabsTrigger value="overdue">Overdue ({plan.overdueTasks.length})</TabsTrigger>
            <TabsTrigger value="upcoming">Upcoming ({plan.upcomingTasks.length})</TabsTrigger>
            <TabsTrigger value="weekly">Weekly Calendar</TabsTrigger>
            <TabsTrigger value="all">All Tasks ({plan.allTasks.length})</TabsTrigger>
          </TabsList>

          <TabsContent value="today" className="space-y-3">
            {plan.todayTasks.length === 0 ? (
              <EmptyState
                icon={ListTodo}
                title="No tasks scheduled for today"
                description="Generate a schedule or reschedule an upcoming task to today."
              />
            ) : (
              plan.todayTasks.map(renderTaskCard)
            )}
          </TabsContent>

          <TabsContent value="overdue" className="space-y-3">
            {plan.overdueTasks.length === 0 ? (
              <EmptyState
                icon={CheckCircle2}
                title="No overdue revision tasks"
                description="You are caught up on your scheduled revision sessions."
              />
            ) : (
              <div className="space-y-3">
                <div className="flex items-center gap-2 rounded-md border border-[#F59E0B]/40 bg-[#F59E0B]/10 p-3 text-sm text-[#F59E0B]">
                  <AlertTriangle className="h-4 w-4 shrink-0" />
                  Overdue tasks remain flagged here until you complete, skip, or explicitly
                  reschedule them.
                </div>
                {plan.overdueTasks.map(renderTaskCard)}
              </div>
            )}
          </TabsContent>

          <TabsContent value="upcoming" className="space-y-3">
            {plan.upcomingTasks.length === 0 ? (
              <EmptyState
                icon={Calendar}
                title="No upcoming tasks scheduled"
                description="Click Generate Schedule to populate the next 7 days."
              />
            ) : (
              plan.upcomingTasks.map(renderTaskCard)
            )}
          </TabsContent>

          <TabsContent value="weekly" className="space-y-4">
            {weeklyGroups.length === 0 ? (
              <EmptyState
                icon={Calendar}
                title="No weekly schedule generated yet"
                description="Click Generate Schedule to build your weekly plan."
              />
            ) : (
              <div className="grid gap-4 md:grid-cols-2">
                {weeklyGroups.map(([dateIso, tasks]) => (
                  <Card key={dateIso}>
                    <CardHeader className="pb-3">
                      <div className="flex items-center justify-between">
                        <CardTitle className="text-base">{dateIso}</CardTitle>
                        <Badge variant="outline">
                          {tasks.reduce((sum, t) => sum + t.recommended_minutes, 0)} min
                        </Badge>
                      </div>
                    </CardHeader>
                    <CardContent className="space-y-2">
                      {tasks.map((task) => (
                        <div
                          key={task.id}
                          className="flex items-center justify-between rounded-md border border-[#27272A] bg-[#18181B] px-3 py-2 text-sm"
                        >
                          <div className="min-w-0 pr-2">
                            <p className="truncate font-medium text-[#FAFAFA]">{task.title}</p>
                            <p className="text-xs text-[#A1A1AA]">
                              {task.start_time ?? "Flexible"} · {task.recommended_minutes} min
                            </p>
                          </div>
                          <Badge variant={priorityBadgeVariant(task.priority)}>
                            {task.priority}
                          </Badge>
                        </div>
                      ))}
                    </CardContent>
                  </Card>
                ))}
              </div>
            )}
          </TabsContent>

          <TabsContent value="all" className="space-y-3">
            {plan.allTasks.length === 0 ? (
              <EmptyState
                icon={ListTodo}
                title="No revision tasks yet"
                description="Generate a schedule from your active study goal."
              />
            ) : (
              plan.allTasks.map(renderTaskCard)
            )}
          </TabsContent>
        </Tabs>
      )}
    </div>
  );
}
