import Link from "next/link";
import {
  Award,
  BookOpen,
  CalendarClock,
  CheckSquare,
  Flame,
  Layers,
  PlusCircle,
  Timer,
  TrendingUp,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { PageHeader } from "@/components/ui/page-header";
import { requireUser } from "@/lib/auth/session";
import { getAnalyticsDashboardData } from "@/services/analytics/analytics.service";
import { listUserLectures } from "@/services/lectures/lecture.service";
import { getRevisionPlanView } from "@/services/revision/revision.service";

export default async function DashboardPage() {
  const user = await requireUser();

  const [lectures, revisionPlan, analytics] = await Promise.all([
    listUserLectures(user.id).catch(() => []),
    getRevisionPlanView(user.id).catch(() => ({
      goals: [],
      todayIso: "",
      todayTasks: [],
      overdueTasks: [],
      upcomingTasks: [],
      allTasks: [],
      remainingTodayMinutes: 0,
    })),
    getAnalyticsDashboardData(user.id, { range: "7d", timeZone: "UTC" }).catch(() => null),
  ]);

  const recentLectures = lectures.slice(0, 4);
  const priorityTasks = [...revisionPlan.overdueTasks, ...revisionPlan.todayTasks].slice(0, 4);
  const activeGoal = revisionPlan.goals[0] ?? null;
  const topicAttention =
    analytics?.topicMastery.find((t) => t.state === "needs_practice") ??
    analytics?.topicMastery[0] ??
    null;

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <PageHeader
        title="Welcome to LectureFlow"
        description="Your centralized workspace for lecture notes, active recall, revision planning, and persistent learning memory."
        actions={
          <Button asChild>
            <Link href="/lectures/new">
              <PlusCircle className="h-4 w-4" />
              Import a lecture
            </Link>
          </Button>
        }
      />

      {/* Live Learning Snapshot */}
      <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardHeader className="pb-2">
            <div className="flex items-center justify-between">
              <CardTitle className="text-xs font-medium uppercase tracking-wider text-[#A1A1AA]">
                Study Time (7d)
              </CardTitle>
              <Timer className="h-4 w-4 text-[#A3E635]" />
            </div>
          </CardHeader>
          <CardContent>
            <p className="text-2xl font-semibold text-[#FAFAFA]">
              {analytics ? `${analytics.overview.actualStudyMinutes} min` : "0 min"}
            </p>
            <Link href="/analytics" className="text-xs text-[#A1A1AA] hover:text-[#A3E635]">
              Open Learning Analytics →
            </Link>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <div className="flex items-center justify-between">
              <CardTitle className="text-xs font-medium uppercase tracking-wider text-[#A1A1AA]">
                Current Streak
              </CardTitle>
              <Flame className="h-4 w-4 text-[#F59E0B]" />
            </div>
          </CardHeader>
          <CardContent>
            <p className="text-2xl font-semibold text-[#FAFAFA]">
              {analytics ? `${analytics.overview.currentStreak} days` : "0 days"}
            </p>
            <p className="text-xs text-[#A1A1AA]">Verified active study days</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <div className="flex items-center justify-between">
              <CardTitle className="text-xs font-medium uppercase tracking-wider text-[#A1A1AA]">
                Flashcards Due
              </CardTitle>
              <Layers className="h-4 w-4 text-[#A3E635]" />
            </div>
          </CardHeader>
          <CardContent>
            <p className="text-2xl font-semibold text-[#FAFAFA]">
              {analytics ? analytics.overview.flashcardsDue : 0}
            </p>
            <Link href="/flashcards" className="text-xs text-[#A1A1AA] hover:text-[#A3E635]">
              Review due cards →
            </Link>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <div className="flex items-center justify-between">
              <CardTitle className="text-xs font-medium uppercase tracking-wider text-[#A1A1AA]">
                Recent Quiz Avg
              </CardTitle>
              <Award className="h-4 w-4 text-[#A3E635]" />
            </div>
          </CardHeader>
          <CardContent>
            <p className="text-2xl font-semibold text-[#FAFAFA]">
              {analytics?.overview.averageQuizScore !== null &&
              analytics?.overview.averageQuizScore !== undefined
                ? `${analytics.overview.averageQuizScore}%`
                : "No quizzes"}
            </p>
            <Link href="/quizzes" className="text-xs text-[#A1A1AA] hover:text-[#A3E635]">
              Take a quiz →
            </Link>
          </CardContent>
        </Card>
      </section>

      {/* Quick Access Row */}
      <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <Card>
          <CardHeader className="pb-3">
            <div className="flex items-center justify-between">
              <CardTitle className="text-sm font-medium text-[#A1A1AA]">Import Lecture</CardTitle>
              <BookOpen className="h-4 w-4 text-[#A3E635]" />
            </div>
          </CardHeader>
          <CardContent className="space-y-3">
            <p className="text-sm text-[#A1A1AA]">
              Prepare YouTube URLs, transcripts, or notes for structured study generation.
            </p>
            <Button variant="secondary" size="sm" asChild>
              <Link href="/lectures/new">Import Lecture</Link>
            </Button>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-3">
            <div className="flex items-center justify-between">
              <CardTitle className="text-sm font-medium text-[#A1A1AA]">Flashcards</CardTitle>
              <Layers className="h-4 w-4 text-[#A3E635]" />
            </div>
          </CardHeader>
          <CardContent className="space-y-3">
            <p className="text-sm text-[#A1A1AA]">
              Review active-recall decks generated from your lecture topics.
            </p>
            <Button variant="secondary" size="sm" asChild>
              <Link href="/flashcards">Open Flashcards</Link>
            </Button>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-3">
            <div className="flex items-center justify-between">
              <CardTitle className="text-sm font-medium text-[#A1A1AA]">Quizzes</CardTitle>
              <CheckSquare className="h-4 w-4 text-[#A3E635]" />
            </div>
          </CardHeader>
          <CardContent className="space-y-3">
            <p className="text-sm text-[#A1A1AA]">
              Test comprehension with MCQ and conceptual questions.
            </p>
            <Button variant="secondary" size="sm" asChild>
              <Link href="/quizzes">Open Quizzes</Link>
            </Button>
          </CardContent>
        </Card>
      </section>

      {/* Main Workspace */}
      <section className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <div className="flex items-center justify-between">
              <div>
                <CardTitle>Recent Lectures</CardTitle>
                <CardDescription>Lectures you have imported will appear here.</CardDescription>
              </div>
              <Badge variant="outline">{recentLectures.length}</Badge>
            </div>
          </CardHeader>
          <CardContent>
            {recentLectures.length === 0 ? (
              <EmptyState
                icon={BookOpen}
                title="No lectures yet"
                description="Import a YouTube lecture or upload a .txt, .srt, or .vtt transcript to get started."
                action={
                  <Button size="sm" variant="secondary" asChild>
                    <Link href="/lectures/new">Import Lecture</Link>
                  </Button>
                }
              />
            ) : (
              <ul className="space-y-2.5">
                {recentLectures.map((lec) => (
                  <li
                    key={lec.id}
                    className="flex items-center justify-between rounded-lg border border-[#27272A] bg-[#18181B] px-3.5 py-2.5"
                  >
                    <Link
                      href={`/lectures/${lec.id}`}
                      className="truncate text-sm font-medium text-[#FAFAFA] hover:text-[#A3E635]"
                    >
                      {lec.title}
                    </Link>
                    <Badge variant="accent" className="ml-2 shrink-0">
                      {lec.status}
                    </Badge>
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <div className="flex items-center justify-between">
              <div>
                <CardTitle>Learning Progress</CardTitle>
                <CardDescription>
                  Topic performance derived from verified quiz attempts and flashcard reviews.
                </CardDescription>
              </div>
              <Button variant="ghost" size="sm" asChild>
                <Link href="/analytics">View All</Link>
              </Button>
            </div>
          </CardHeader>
          <CardContent>
            {!analytics || analytics.topicMastery.length === 0 ? (
              <EmptyState
                icon={TrendingUp}
                title="No mastery data recorded"
                description="Progress metrics will populate automatically once quizzes or flashcards are completed."
                action={
                  <Button size="sm" variant="secondary" asChild>
                    <Link href="/analytics">Open Analytics</Link>
                  </Button>
                }
              />
            ) : (
              <div className="space-y-3">
                {topicAttention && (
                  <div className="rounded-lg border border-[#27272A] bg-[#18181B] p-3">
                    <div className="flex items-center justify-between">
                      <span className="text-sm font-medium text-[#FAFAFA]">
                        Focus Topic: {topicAttention.topic}
                      </span>
                      <Badge
                        variant={topicAttention.state === "needs_practice" ? "danger" : "accent"}
                      >
                        {topicAttention.state.replace("_", " ")}
                      </Badge>
                    </div>
                    <p className="mt-1 text-xs text-[#A1A1AA]">
                      {topicAttention.evidenceCount} verified signal(s)
                      {topicAttention.averageQuizPercent !== null
                        ? ` · ${topicAttention.averageQuizPercent}% quiz avg`
                        : ""}
                    </p>
                  </div>
                )}
                <p className="text-xs text-[#A1A1AA]">
                  Tracking {analytics.topicMastery.length} topic(s) across{" "}
                  {analytics.overview.quizAttempts} submitted quiz attempt(s) and{" "}
                  {analytics.overview.flashcardsReviewed} flashcard review(s).
                </p>
              </div>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <div className="flex items-center justify-between">
              <div>
                <CardTitle>Upcoming Revision</CardTitle>
                <CardDescription>
                  {activeGoal?.exam_date
                    ? `${activeGoal.subject_name} · Exam: ${activeGoal.exam_date}`
                    : "Personalized revision tasks based on study goals and weak topics."}
                </CardDescription>
              </div>
              <Button variant="ghost" size="sm" asChild>
                <Link href="/revision">Open Planner</Link>
              </Button>
            </div>
          </CardHeader>
          <CardContent>
            {priorityTasks.length === 0 ? (
              <EmptyState
                icon={CalendarClock}
                title="No revision tasks due today"
                description="Configure a study goal in the Revision Planner to generate your daily schedule."
                action={
                  <Button size="sm" variant="secondary" asChild>
                    <Link href="/revision">Open Revision Planner</Link>
                  </Button>
                }
              />
            ) : (
              <ul className="space-y-2.5">
                {priorityTasks.map((task) => (
                  <li
                    key={task.id}
                    className="flex items-center justify-between rounded-lg border border-[#27272A] bg-[#18181B] px-3.5 py-2.5"
                  >
                    <div className="min-w-0 pr-2">
                      <p className="truncate text-sm font-medium text-[#FAFAFA]">{task.title}</p>
                      <p className="text-xs text-[#A1A1AA]">
                        {task.scheduled_date} · {task.recommended_minutes} min
                      </p>
                    </div>
                    <Badge variant={task.priority === "high" ? "danger" : "outline"}>
                      {task.priority}
                    </Badge>
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <div className="flex items-center justify-between">
              <div>
                <CardTitle>Geniffy Memory Overview</CardTitle>
                <CardDescription>
                  Persistent cross-session preferences, study goals, and verified quiz outcomes.
                </CardDescription>
              </div>
              <Badge variant="accent">Geniffy</Badge>
            </div>
          </CardHeader>
          <CardContent className="space-y-3">
            <p className="text-sm text-[#A1A1AA]">
              Inspect, manage, or forget persistent learner memories stored in your isolated Geniffy
              space.
            </p>
            <Button size="sm" variant="secondary" asChild>
              <Link href="/memory">Inspect Memory View</Link>
            </Button>
          </CardContent>
        </Card>
      </section>
    </div>
  );
}
