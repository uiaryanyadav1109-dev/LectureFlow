import Link from "next/link";
import {
  BookOpen,
  Brain,
  CalendarClock,
  CheckSquare,
  Layers,
  PlusCircle,
  TrendingUp,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { PageHeader } from "@/components/ui/page-header";
import { requireUser } from "@/lib/auth/session";
import { listUserLectures } from "@/services/lectures/lecture.service";

export default async function DashboardPage() {
  const user = await requireUser();
  const lectures = await listUserLectures(user.id).catch(() => []);
  const recentLectures = lectures.slice(0, 4);

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <PageHeader
        title="Welcome to LectureFlow"
        description="Your centralized workspace for lecture notes, active recall, and persistent learning memory."
        actions={
          <Button asChild>
            <Link href="/lectures/new">
              <PlusCircle className="h-4 w-4" />
              Import a lecture
            </Link>
          </Button>
        }
      />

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

      {/* Main Workspace Placeholders (No Fabricated Analytics) */}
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
                  Topic mastery derived from verified quiz attempts.
                </CardDescription>
              </div>
              <Badge variant="outline">Awaiting Data</Badge>
            </div>
          </CardHeader>
          <CardContent>
            <EmptyState
              icon={TrendingUp}
              title="No mastery data recorded"
              description="Progress metrics will populate automatically once quizzes are completed."
            />
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <div className="flex items-center justify-between">
              <div>
                <CardTitle>Upcoming Revision</CardTitle>
                <CardDescription>Personalized revision tasks based on weak topics.</CardDescription>
              </div>
              <Badge variant="outline">Empty</Badge>
            </div>
          </CardHeader>
          <CardContent>
            <EmptyState
              icon={CalendarClock}
              title="No revision tasks scheduled"
              description="Revision recommendations will appear here after your first study sessions."
            />
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <div className="flex items-center justify-between">
              <div>
                <CardTitle>Geniffy Memory Overview</CardTitle>
                <CardDescription>
                  Persistent cross-session preferences, goals, and verified outcomes.
                </CardDescription>
              </div>
              <Badge variant="accent">Geniffy</Badge>
            </div>
          </CardHeader>
          <CardContent>
            <EmptyState
              icon={Brain}
              title="Memory space not connected yet"
              description="Your isolated Geniffy memory space will sync preferences and verified quiz outcomes in a later phase."
              action={
                <Button size="sm" variant="secondary" asChild>
                  <Link href="/memory">Inspect Memory View</Link>
                </Button>
              }
            />
          </CardContent>
        </Card>
      </section>
    </div>
  );
}
