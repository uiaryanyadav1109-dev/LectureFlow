import "server-only";
import { toLocalDateKey } from "@/lib/analytics/metrics";
import { prioritizeTopics, type TopicEvidenceInput } from "@/lib/revision/prioritizer";
import { generateDeterministicSchedule, type RevisionTaskType } from "@/lib/revision/scheduler";
import { createClient } from "@/lib/supabase/server";
import { retrievePersonalizedContext } from "@/services/memory/memory-retrieval.service";
import { writeLearnerMemory } from "@/services/memory/memory-write.service";

export interface StudyGoalRecord {
  id: string;
  user_id: string;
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
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export async function listStudyGoals(userId: string): Promise<StudyGoalRecord[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("study_goals")
    .select("*")
    .eq("user_id", userId)
    .order("updated_at", { ascending: false });

  if (error) throw new Error("Unable to load study goals.");
  return (data ?? []) as StudyGoalRecord[];
}

export async function upsertStudyGoal(
  userId: string,
  input: {
    id?: string;
    subjectName: string;
    topics: Array<{ name: string; importance: "high" | "medium" | "low" }>;
    examDate?: string | null;
    targetCompletionDate?: string | null;
    dailyStudyMinutes: number;
    preferredDays: number[];
    sessionMinutes: number;
    breakMinutes: number;
    preferredMethods: RevisionTaskType[];
    timezone: string;
  }
) {
  const supabase = await createClient();
  const payload = {
    user_id: userId,
    subject_name: input.subjectName,
    topics: input.topics,
    exam_date: input.examDate ?? null,
    target_completion_date: input.targetCompletionDate ?? null,
    daily_study_minutes: input.dailyStudyMinutes,
    preferred_days: input.preferredDays,
    session_minutes: input.sessionMinutes,
    break_minutes: input.breakMinutes,
    preferred_methods: input.preferredMethods,
    timezone: input.timezone,
    is_active: true,
  };

  const query = input.id
    ? supabase
        .from("study_goals")
        .update(payload)
        .eq("id", input.id)
        .eq("user_id", userId)
        .select()
        .single()
    : supabase.from("study_goals").insert(payload).select().single();

  const { data, error } = await query;
  if (error || !data) throw new Error("Unable to save study goal.");

  // Sync confirmed goal to Geniffy (non-blocking)
  try {
    await writeLearnerMemory(userId, {
      category: "learning_goal",
      source: "confirmed_goal",
      sourceId: data.id as string,
      topic: input.subjectName,
      title: `Study Goal: ${input.subjectName}`,
      externalId: `study-goal-${data.id}`,
      text: `Confirmed study goal for ${input.subjectName} (${input.dailyStudyMinutes}m/day${
        input.examDate ? `, exam on ${input.examDate}` : ""
      }). Topics: ${input.topics.map((t) => t.name).join(", ")}.`,
    });
  } catch {
    // Non-blocking
  }

  return data as StudyGoalRecord;
}

export async function generateRevisionPlan(userId: string, goalId: string, daysToSchedule = 7) {
  const supabase = await createClient();
  const { data: goal } = await supabase
    .from("study_goals")
    .select("*")
    .eq("id", goalId)
    .eq("user_id", userId)
    .maybeSingle();

  if (!goal) return null;
  const typedGoal = goal as StudyGoalRecord;

  const [progressRes, cardsRes, reviewsRes] = await Promise.all([
    supabase.from("learning_progress").select("*").eq("user_id", userId),
    supabase
      .from("flashcards")
      .select("id, topic_tag, difficulty, next_review_at")
      .eq("user_id", userId),
    supabase
      .from("flashcard_reviews")
      .select("flashcard_id, rating")
      .eq("user_id", userId)
      .order("reviewed_at", { ascending: false })
      .limit(200),
  ]);

  let personalizationUsed = false;
  try {
    const ctx = await retrievePersonalizedContext({
      userId,
      topic: typedGoal.subject_name,
      task: "Generate revision schedule",
    });
    personalizationUsed = ctx.memory_available;
  } catch {
    personalizationUsed = false;
  }

  const nowMs = Date.now();
  const progressByTopic = new Map(
    (progressRes.data ?? []).map((p) => [String(p.topic_name).toLowerCase(), p])
  );
  const againHardCardIds = new Set(
    (reviewsRes.data ?? [])
      .filter((r) => r.rating === "again" || r.rating === "hard")
      .map((r) => String(r.flashcard_id))
  );

  const daysUntilExam = typedGoal.exam_date
    ? Math.ceil((Date.parse(`${typedGoal.exam_date}T00:00:00Z`) - nowMs) / 86_400_000)
    : null;

  const evidenceInputs: TopicEvidenceInput[] = typedGoal.topics.map((t) => {
    const prog = progressByTopic.get(t.name.toLowerCase());
    const topicCards = (cardsRes.data ?? []).filter(
      (c) => String(c.topic_tag).toLowerCase() === t.name.toLowerCase()
    );
    const overdueCount = topicCards.filter(
      (c) => c.next_review_at && new Date(String(c.next_review_at)).getTime() <= nowMs
    ).length;
    const againHardCount = topicCards.filter((c) => againHardCardIds.has(String(c.id))).length;
    const daysSinceLast = prog?.last_studied_at
      ? Math.floor((nowMs - new Date(String(prog.last_studied_at)).getTime()) / 86_400_000)
      : null;

    return {
      topic: t.name,
      quizAccuracyPercent: prog ? Number(prog.mastery_score) : null,
      quizAttemptsCount: prog ? Number(prog.attempts_count) : 0,
      againOrHardFlashcardCount: againHardCount,
      overdueFlashcardCount: overdueCount,
      daysSinceLastStudied: daysSinceLast,
      daysUntilExam,
      userImportance: t.importance,
    };
  });

  const prioritized = prioritizeTopics(evidenceInputs);
  const todayIso = toLocalDateKey(new Date().toISOString(), typedGoal.timezone || "UTC");

  const scheduled = generateDeterministicSchedule({
    subjectName: typedGoal.subject_name,
    goalId: typedGoal.id,
    prioritizedTopics: prioritized,
    dailyStudyMinutes: typedGoal.daily_study_minutes,
    sessionMinutes: typedGoal.session_minutes,
    breakMinutes: typedGoal.break_minutes,
    preferredDays: typedGoal.preferred_days,
    preferredMethods: typedGoal.preferred_methods,
    startDateIso: todayIso,
    daysToSchedule,
  });

  // Replace only future/today pending tasks for this goal (never delete completed or overdue history)
  await supabase
    .from("revision_tasks")
    .delete()
    .eq("user_id", userId)
    .eq("goal_id", typedGoal.id)
    .eq("status", "pending")
    .gte("scheduled_date", todayIso);

  const insertRows = scheduled.map((s) => ({
    user_id: userId,
    goal_id: s.goalId,
    subject_name: s.subjectName,
    topic_name: s.topicName,
    task_title: s.taskTitle,
    task_type: s.taskType,
    recommended_minutes: s.recommendedMinutes,
    scheduled_date: s.scheduledDate,
    due_date: s.scheduledDate,
    start_time: s.startTime,
    priority: s.priority,
    reason: s.reason,
    evidence_category: s.evidenceCategory,
    sort_order: s.sortOrder,
    status: "pending",
  }));

  if (insertRows.length > 0) {
    const { error: insErr } = await supabase.from("revision_tasks").insert(insertRows);
    if (insErr) throw new Error("Unable to save revision schedule.");
  }

  return {
    tasksCreated: insertRows.length,
    prioritizedTopics: prioritized,
    personalizationUsed,
  };
}

export async function getRevisionPlanView(userId: string) {
  const supabase = await createClient();
  const [goalsRes, tasksRes] = await Promise.all([
    supabase
      .from("study_goals")
      .select("*")
      .eq("user_id", userId)
      .order("updated_at", { ascending: false }),
    supabase
      .from("revision_tasks")
      .select("*")
      .eq("user_id", userId)
      .order("scheduled_date", { ascending: true })
      .order("sort_order", { ascending: true }),
  ]);

  const goals = (goalsRes.data ?? []) as StudyGoalRecord[];
  const tz = goals[0]?.timezone || "UTC";
  const todayIso = toLocalDateKey(new Date().toISOString(), tz);

  const tasks = tasksRes.data ?? [];
  const todayTasks = tasks.filter((t) => t.scheduled_date === todayIso);
  const overdueTasks = tasks.filter(
    (t) => t.status === "pending" && String(t.scheduled_date) < todayIso
  );
  const upcomingTasks = tasks.filter(
    (t) => t.status === "pending" && String(t.scheduled_date) > todayIso
  );

  const remainingTodayMinutes = todayTasks
    .filter((t) => t.status === "pending")
    .reduce((sum, t) => sum + Number(t.recommended_minutes ?? 25), 0);

  return {
    goals,
    todayIso,
    todayTasks,
    overdueTasks,
    upcomingTasks,
    allTasks: tasks,
    remainingTodayMinutes,
  };
}

export async function updateRevisionTask(
  userId: string,
  taskId: string,
  input: {
    status?: "pending" | "completed" | "skipped" | "dismissed";
    scheduledDate?: string;
    recommendedMinutes?: number;
    priority?: "high" | "medium" | "low";
    sortOrder?: number;
  }
) {
  const supabase = await createClient();
  const payload: Record<string, unknown> = {};
  if (input.status !== undefined) {
    payload.status = input.status;
    payload.completed_at = input.status === "completed" ? new Date().toISOString() : null;
  }
  if (input.scheduledDate !== undefined) {
    payload.scheduled_date = input.scheduledDate;
    payload.due_date = input.scheduledDate;
  }
  if (input.recommendedMinutes !== undefined)
    payload.recommended_minutes = input.recommendedMinutes;
  if (input.priority !== undefined) payload.priority = input.priority;
  if (input.sortOrder !== undefined) payload.sort_order = input.sortOrder;

  const { data, error } = await supabase
    .from("revision_tasks")
    .update(payload)
    .eq("id", taskId)
    .eq("user_id", userId)
    .select()
    .maybeSingle();

  if (error || !data) return null;

  if (input.status === "completed") {
    try {
      await writeLearnerMemory(userId, {
        category: "learning_history",
        source: "completed_learning_activity",
        sourceId: taskId,
        topic: String(data.topic_name),
        title: `Completed revision: ${data.topic_name}`,
        externalId: `rev-done-${taskId}`,
        text: `Completed revision task "${data.task_title ?? data.topic_name}" (${data.recommended_minutes}m).`,
      });
    } catch {
      // Non-blocking
    }
  }

  return data;
}
