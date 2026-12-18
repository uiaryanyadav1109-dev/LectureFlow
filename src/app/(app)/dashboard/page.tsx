import Link from "next/link";
import { BookOpen, Brain, AlertTriangle, CalendarClock, PlusCircle } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import type { Lecture, LearningProgress, RevisionTask } from "@/types/database";

export default async function DashboardPage() {
  const supabase = await createClient();

  const [lecturesRes, progressRes, revisionRes] = await Promise.all([
    supabase
      .from("lectures")
      .select("*")
      .order("created_at", { ascending: false })
      .limit(5),
    supabase.from("learning_progress").select("*").order("mastery_score", { ascending: true }),
    supabase
      .from("revision_tasks")
      .select("*")
      .eq("status", "pending")
      .order("due_date", { ascending: true })
      .limit(5),
  ]);

  const lectures = (lecturesRes.data ?? []) as Lecture[];
  const progress = (progressRes.data ?? []) as LearningProgress[];
  const revisionTasks = (revisionRes.data ?? []) as RevisionTask[];

  const weakTopics = progress.filter((p) => p.status === "weak");
  const avgMastery =
    progress.length > 0
      ? Math.round(progress.reduce((sum, p) => sum + p.mastery_score, 0) / progress.length)
      : 0;

  return (
    <div className="mx-auto max-w-6xl space-y-8">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Dashboard</h1>
        <p className="mt-1 text-sm text-[#A1A1AA]">
          Track your lectures, topic mastery, and personalized revision queue.
        </p>
      </div>

      <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-xl border border-[#27272A] bg-[#111114] p-5">
          <div className="flex items-center justify-between text-xs text-[#A1A1AA]">
            <span>Lectures</span>
            <BookOpen className="h-4 w-4 text-[#A3E635]" />
          </div>
          <div className="mt-2 text-2xl font-bold">{lectures.length}</div>
        </div>

        <div className="rounded-xl border border-[#27272A] bg-[#111114] p-5">
          <div className="flex items-center justify-between text-xs text-[#A1A1AA]">
            <span>Average Mastery</span>
            <Brain className="h-4 w-4 text-[#A3E635]" />
          </div>
          <div className="mt-2 text-2xl font-bold">{avgMastery}%</div>
        </div>

        <div className="rounded-xl border border-[#27272A] bg-[#111114] p-5">
          <div className="flex items-center justify-between text-xs text-[#A1A1AA]">
            <span>Weak Topics</span>
            <AlertTriangle className="h-4 w-4 text-[#F59E0B]" />
          </div>
          <div className="mt-2 text-2xl font-bold">{weakTopics.length}</div>
        </div>

        <div className="rounded-xl border border-[#27272A] bg-[#111114] p-5">
          <div className="flex items-center justify-between text-xs text-[#A1A1AA]">
            <span>Due Revisions</span>
            <CalendarClock className="h-4 w-4 text-[#A3E635]" />
          </div>
          <div className="mt-2 text-2xl font-bold">{revisionTasks.length}</div>
        </div>
      </section>

      <section className="grid gap-6 lg:grid-cols-2">
        <div className="rounded-xl border border-[#27272A] bg-[#111114] p-6">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-semibold">Recent Lectures</h2>
            <Link href="/lectures/new" className="text-xs font-medium text-[#A3E635] hover:underline">
              + Import new
            </Link>
          </div>
          {lectures.length === 0 ? (
            <div className="mt-6 rounded-lg border border-dashed border-[#27272A] p-6 text-center">
              <p className="text-sm text-[#A1A1AA]">No lectures imported yet.</p>
              <Link
                href="/lectures/new"
                className="mt-3 inline-flex items-center gap-2 rounded-lg bg-[#A3E635] px-4 py-2 text-xs font-semibold text-[#09090B]"
              >
                <PlusCircle className="h-3.5 w-3.5" />
                Import Your First Lecture
              </Link>
            </div>
          ) : (
            <ul className="mt-4 space-y-3">
              {lectures.map((lec) => (
                <li
                  key={lec.id}
                  className="flex items-center justify-between rounded-lg border border-[#27272A] bg-[#18181B] px-4 py-3"
                >
                  <div className="min-w-0">
                    <Link
                      href={`/lectures/${lec.id}`}
                      className="block truncate text-sm font-medium hover:text-[#A3E635]"
                    >
                      {lec.title}
                    </Link>
                    <span className="text-xs text-[#A1A1AA]">{lec.source_kind}</span>
                  </div>
                  <span className="ml-3 rounded-full border border-[#27272A] px-2.5 py-0.5 font-mono text-xs text-[#A3E635]">
                    {lec.status}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </div>

        <div className="rounded-xl border border-[#27272A] bg-[#111114] p-6">
          <h2 className="text-base font-semibold">Weak Topics &amp; Upcoming Revision</h2>
          {weakTopics.length === 0 && revisionTasks.length === 0 ? (
            <p className="mt-6 text-sm text-[#A1A1AA]">
              Complete a lecture quiz to track topic mastery and unlock personalized revision tasks.
            </p>
          ) : (
            <ul className="mt-4 space-y-3">
              {weakTopics.slice(0, 4).map((topic) => (
                <li
                  key={topic.id}
                  className="flex items-center justify-between rounded-lg border border-[#27272A] bg-[#18181B] px-4 py-3"
                >
                  <span className="text-sm font-medium">{topic.topic_name}</span>
                  <span className="font-mono text-xs text-[#EF4444]">
                    {topic.mastery_score}% mastery
                  </span>
                </li>
              ))}
            </ul>
          )}
        </div>
      </section>
    </div>
  );
}
