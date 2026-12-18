import "server-only";
import {
  calculateStudyStreaks,
  evaluateTopicPerformance,
  isWithinDateRange,
  toLocalDateKey,
  type DateRangeFilter,
} from "@/lib/analytics/metrics";
import { createClient } from "@/lib/supabase/server";

export class ActiveSessionConflictError extends Error {
  constructor() {
    super("An active study session is already running. End it before starting a new one.");
    this.name = "ActiveSessionConflictError";
  }
}

export async function getActiveStudySession(userId: string) {
  const supabase = await createClient();
  const { data } = await supabase
    .from("study_sessions")
    .select("*")
    .eq("user_id", userId)
    .eq("status", "active")
    .maybeSingle();
  return data ?? null;
}

export async function startStudySession(
  userId: string,
  input: {
    lectureId?: string | null;
    subjectName?: string;
    topicName?: string;
    sessionType: "reading" | "flashcards" | "quiz" | "tutor" | "revision";
  }
) {
  const supabase = await createClient();
  const active = await getActiveStudySession(userId);
  if (active) {
    throw new ActiveSessionConflictError();
  }

  if (input.lectureId) {
    const { data: lec } = await supabase
      .from("lectures")
      .select("id")
      .eq("id", input.lectureId)
      .eq("user_id", userId)
      .maybeSingle();
    if (!lec) return null;
  }

  const { data, error } = await supabase
    .from("study_sessions")
    .insert({
      user_id: userId,
      lecture_id: input.lectureId ?? null,
      subject_name: input.subjectName ?? null,
      topic_name: input.topicName ?? null,
      session_type: input.sessionType,
      status: "active",
      started_at: new Date().toISOString(),
    })
    .select()
    .single();

  if (error) {
    if (error.code === "23505") throw new ActiveSessionConflictError();
    throw new Error("Unable to start study session.");
  }

  return data;
}

export async function endStudySession(
  userId: string,
  sessionId: string,
  input: { status: "completed" | "interrupted"; notes?: string }
) {
  const supabase = await createClient();
  const { data: session } = await supabase
    .from("study_sessions")
    .select("*")
    .eq("id", sessionId)
    .eq("user_id", userId)
    .maybeSingle();

  if (!session) return null;
  if (session.status !== "active") return session;

  const endNow = new Date();
  const startMs = new Date(String(session.started_at)).getTime();
  // Server-side duration clamped to [0, 8 hours]
  const durationSeconds = Math.min(
    28_800,
    Math.max(0, Math.round((endNow.getTime() - startMs) / 1000))
  );

  const { data, error } = await supabase
    .from("study_sessions")
    .update({
      status: input.status,
      ended_at: endNow.toISOString(),
      duration_seconds: durationSeconds,
      notes: input.notes ?? session.notes,
    })
    .eq("id", sessionId)
    .eq("user_id", userId)
    .select()
    .single();

  if (error) throw new Error("Unable to end study session.");
  return data;
}

export async function getAnalyticsDashboardData(
  userId: string,
  options?: { range?: DateRangeFilter; timeZone?: string }
) {
  const range = options?.range ?? "30d";
  const timeZone = options?.timeZone ?? "UTC";
  const supabase = await createClient();

  const [
    lecturesRes,
    notesRes,
    cardsRes,
    reviewsRes,
    attemptsRes,
    tasksRes,
    sessionsRes,
    activeSession,
  ] = await Promise.all([
    supabase.from("lectures").select("id, status, created_at").eq("user_id", userId),
    supabase.from("learning_notes").select("id, created_at").eq("user_id", userId),
    supabase
      .from("flashcards")
      .select("id, topic_tag, next_review_at, mastery_status")
      .eq("user_id", userId),
    supabase
      .from("flashcard_reviews")
      .select("id, flashcard_id, rating, reviewed_at")
      .eq("user_id", userId)
      .order("reviewed_at", { ascending: true }),
    supabase
      .from("quiz_attempts")
      .select("id, score_percent, topic_breakdown, completed_at, status")
      .eq("user_id", userId)
      .eq("status", "submitted")
      .order("completed_at", { ascending: true }),
    supabase.from("revision_tasks").select("id, status, completed_at").eq("user_id", userId),
    supabase
      .from("study_sessions")
      .select("*")
      .eq("user_id", userId)
      .neq("status", "active")
      .order("started_at", { ascending: true }),
    getActiveStudySession(userId),
  ]);

  const now = new Date();
  const nowMs = now.getTime();

  const sessions = (sessionsRes.data ?? []).filter((s) =>
    isWithinDateRange(String(s.started_at), range, now)
  );
  const attempts = (attemptsRes.data ?? []).filter((a) =>
    isWithinDateRange(String(a.completed_at), range, now)
  );
  const reviews = (reviewsRes.data ?? []).filter((r) =>
    isWithinDateRange(String(r.reviewed_at), range, now)
  );

  const totalStudySeconds = sessions.reduce((sum, s) => sum + Number(s.duration_seconds ?? 0), 0);
  const avgQuizScore =
    attempts.length > 0
      ? Math.round(
          attempts.reduce((sum, a) => sum + Number(a.score_percent ?? 0), 0) / attempts.length
        )
      : null;

  const cards = cardsRes.data ?? [];
  const cardsDue = cards.filter(
    (c) => !c.next_review_at || new Date(String(c.next_review_at)).getTime() <= nowMs
  ).length;

  const tasks = tasksRes.data ?? [];
  const completedTasks = tasks.filter((t) => t.status === "completed").length;
  const pendingTasks = tasks.filter((t) => t.status === "pending").length;

  // Streaks across all verified activity timestamps
  const allActivityTimestamps = [
    ...(sessionsRes.data ?? []).map((s) => String(s.started_at)),
    ...(attemptsRes.data ?? []).map((a) => String(a.completed_at)),
    ...(reviewsRes.data ?? []).map((r) => String(r.reviewed_at)),
    ...tasks
      .filter((t) => t.status === "completed" && t.completed_at)
      .map((t) => String(t.completed_at)),
  ];
  const streaks = calculateStudyStreaks(allActivityTimestamps, timeZone, now);

  // Daily study minutes trend
  const studyByDay = new Map<string, number>();
  for (const s of sessions) {
    const day = toLocalDateKey(String(s.started_at), timeZone);
    studyByDay.set(
      day,
      (studyByDay.get(day) ?? 0) + Math.round(Number(s.duration_seconds ?? 0) / 60)
    );
  }
  const studyTrend = [...studyByDay.entries()].map(([date, minutes]) => ({ date, minutes }));

  // Quiz score trend
  const quizTrend = attempts.map((a) => ({
    date: toLocalDateKey(String(a.completed_at), timeZone),
    score: Number(a.score_percent ?? 0),
  }));

  // Flashcard rating distribution
  const ratingCounts = { again: 0, hard: 0, good: 0, easy: 0 };
  for (const r of reviews) {
    const key = r.rating as keyof typeof ratingCounts;
    if (key in ratingCounts) ratingCounts[key]++;
  }
  const flashcardDistribution = [
    { rating: "Again", count: ratingCounts.again },
    { rating: "Hard", count: ratingCounts.hard },
    { rating: "Good", count: ratingCounts.good },
    { rating: "Easy", count: ratingCounts.easy },
  ];

  // Topic performance aggregation
  const cardTopicMap = new Map(cards.map((c) => [String(c.id), String(c.topic_tag)]));
  const topicQuizMap = new Map<string, number[]>();
  const topicReviewMap = new Map<string, { total: number; againHard: number }>();

  for (const a of attempts) {
    const breakdown = (a.topic_breakdown ?? []) as Array<{ topic: string; percent: number }>;
    for (const tb of breakdown) {
      const arr = topicQuizMap.get(tb.topic) ?? [];
      arr.push(tb.percent);
      topicQuizMap.set(tb.topic, arr);
    }
  }
  for (const r of reviews) {
    const topic = cardTopicMap.get(String(r.flashcard_id));
    if (!topic) continue;
    const prev = topicReviewMap.get(topic) ?? { total: 0, againHard: 0 };
    prev.total++;
    if (r.rating === "again" || r.rating === "hard") prev.againHard++;
    topicReviewMap.set(topic, prev);
  }

  const allTopicNames = new Set([...topicQuizMap.keys(), ...topicReviewMap.keys()]);
  const topicMastery = [...allTopicNames].map((topic) => {
    const quizPercents = topicQuizMap.get(topic) ?? [];
    const revStats = topicReviewMap.get(topic) ?? { total: 0, againHard: 0 };
    const evalRes = evaluateTopicPerformance({
      quizPercentages: quizPercents,
      flashcardReviewsCount: revStats.total,
      againHardCount: revStats.againHard,
    });
    return { topic, ...evalRes };
  });

  return {
    range,
    timeZone,
    activeSession,
    overview: {
      lecturesProcessed: (lecturesRes.data ?? []).filter((l) => l.status === "completed").length,
      totalStudySessions: sessions.length,
      actualStudyMinutes: Math.round(totalStudySeconds / 60),
      totalNotes: (notesRes.data ?? []).length,
      flashcardsReviewed: reviews.length,
      flashcardsDue: cardsDue,
      totalFlashcards: cards.length,
      quizAttempts: attempts.length,
      averageQuizScore: avgQuizScore,
      completedRevisionTasks: completedTasks,
      pendingRevisionTasks: pendingTasks,
      currentStreak: streaks.currentStreak,
      longestStreak: streaks.longestStreak,
    },
    studyTrend,
    quizTrend,
    flashcardDistribution,
    topicMastery,
  };
}
