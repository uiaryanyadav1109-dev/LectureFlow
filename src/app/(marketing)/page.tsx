import Link from "next/link";
import {
  ArrowRight,
  BarChart3,
  BookOpen,
  Brain,
  CalendarClock,
  CheckCircle2,
  CheckSquare,
  ChevronDown,
  Layers,
  Lock,
  MessageSquare,
  ShieldCheck,
  Upload,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { ScrollReveal } from "@/components/ui/scroll-reveal";

const WORKFLOW_STEPS = [
  {
    step: "01",
    title: "Import a lecture",
    description:
      "Paste a YouTube lecture URL for metadata, upload .txt, .srt, or .vtt transcripts, or paste your own lecture notes.",
    icon: Upload,
  },
  {
    step: "02",
    title: "Generate structured study kits",
    description:
      "Turn raw transcripts into topic-wise notes, definitions, flashcards, and MCQ or conceptual quizzes grounded in source timestamps.",
    icon: BookOpen,
  },
  {
    step: "03",
    title: "Build cross-session memory",
    description:
      "Verified quiz outcomes, weak topics, and study preferences persist in your isolated Geniffy space to guide future tutoring and revision.",
    icon: Brain,
  },
];

const CAPABILITIES = [
  {
    title: "Topic-Wise Notes & Summaries",
    description:
      "Short revision sheets, detailed summaries, key definitions, and editable personal notes with clear source boundaries.",
    icon: BookOpen,
  },
  {
    title: "Flashcards & Spaced Repetition",
    description:
      "Active-recall card decks tagged by topic and difficulty with Again, Hard, Good, and Easy scheduling.",
    icon: Layers,
  },
  {
    title: "MCQ & Conceptual Quizzes",
    description:
      "Server-evaluated assessments with explanations, topic breakdowns, and verified weak-topic detection.",
    icon: CheckSquare,
  },
  {
    title: "Source-Grounded AI Tutor",
    description:
      "Ask follow-up questions answered from your lecture segments and notes, complete with timestamp references.",
    icon: MessageSquare,
  },
  {
    title: "Deterministic Revision Planner",
    description:
      "Daily and weekly schedules that respect your study capacity, preferred days, and upcoming exam deadlines.",
    icon: CalendarClock,
  },
  {
    title: "Verified Learning Analytics",
    description:
      "Track real study sessions, quiz trends, flashcard recall, and timezone-aware study streaks without fabricated metrics.",
    icon: BarChart3,
  },
];

const FAQS = [
  {
    q: "What happens if a YouTube video does not allow automatic caption download?",
    a: "YouTube restricts programmatic caption downloads on many public videos. When captions are unavailable, LectureFlow preserves your video metadata and lets you upload a .txt, .srt, or .vtt transcript or paste lecture notes directly.",
  },
  {
    q: "How does Geniffy persistent memory stay private?",
    a: "Every authenticated learner gets an isolated Geniffy memory space accessed strictly from the server. You can inspect every stored preference, goal, and verified outcome on the My Memory page and delete individual items or wipe everything at any time.",
  },
  {
    q: "Does LectureFlow store unverified AI guesses about me?",
    a: "No. Only explicit learner preferences, confirmed study goals, completed revision tasks, and verified quiz outcomes are written to persistent memory.",
  },
  {
    q: "How is my study data protected in the database?",
    a: "PostgreSQL Row Level Security (RLS) is enabled on every user-owned table in Supabase, ensuring your lectures, notes, flashcards, quiz attempts, and analytics are strictly isolated to your account.",
  },
];

export default function LandingPage() {
  return (
    <div className="mx-auto max-w-6xl px-4 py-14 sm:px-6 sm:py-20">
      {/* Hero */}
      <section className="animate-lf-hero mx-auto max-w-3xl text-center">
        <Badge variant="accent" className="mb-6 px-3 py-1">
          Geniffy Persistent Learner Memory
        </Badge>
        <h1 className="text-4xl font-bold tracking-tight text-[#FAFAFA] sm:text-6xl">
          Turn every lecture into <span className="text-[#A3E635]">lasting knowledge.</span>
        </h1>
        <p className="mt-6 text-base leading-relaxed text-[#A1A1AA] sm:text-lg">
          Transform educational lectures into structured notes, interactive flashcards, quizzes,
          grounded AI tutoring, and personalized revision plans.
        </p>
        <div className="mt-9 flex flex-wrap items-center justify-center gap-4">
          <Button size="lg" asChild>
            <Link href="/dashboard">
              Start learning
              <ArrowRight className="h-4 w-4" />
            </Link>
          </Button>
          <Button size="lg" variant="secondary" asChild>
            <Link href="#capabilities">Explore features</Link>
          </Button>
        </div>
      </section>

      {/* Workspace Preview */}
      <ScrollReveal>
        <section aria-label="Workspace Preview" className="mt-16">
          <div className="overflow-hidden rounded-2xl border border-[#27272A] bg-[#111114] shadow-2xl">
            <div className="flex items-center justify-between border-b border-[#27272A] bg-[#18181B]/60 px-4 py-3">
              <div className="flex items-center gap-2">
                <span className="h-2.5 w-2.5 rounded-full bg-[#27272A]" />
                <span className="h-2.5 w-2.5 rounded-full bg-[#27272A]" />
                <span className="h-2.5 w-2.5 rounded-full bg-[#27272A]" />
                <span className="ml-2 font-mono text-xs text-[#A1A1AA]">
                  lectureflow.app / workspace
                </span>
              </div>
              <Badge variant="outline" className="text-[11px]">
                End-to-End Study Loop
              </Badge>
            </div>
            <div className="grid gap-4 p-6 md:grid-cols-4">
              <div className="rounded-xl border border-[#27272A] bg-[#09090B] p-4">
                <p className="font-mono text-[11px] uppercase tracking-wider text-[#A3E635]">
                  1. Source Input
                </p>
                <p className="mt-2 text-sm font-semibold text-[#FAFAFA]">YouTube / Transcript</p>
                <p className="mt-1 text-xs leading-relaxed text-[#A1A1AA]">
                  Normalized segments with preserved timestamps from .srt, .vtt, .txt, or notes.
                </p>
              </div>
              <div className="rounded-xl border border-[#27272A] bg-[#09090B] p-4">
                <p className="font-mono text-[11px] uppercase tracking-wider text-[#A3E635]">
                  2. Active Study
                </p>
                <p className="mt-2 text-sm font-semibold text-[#FAFAFA]">Notes &amp; AI Tutor</p>
                <p className="mt-1 text-xs leading-relaxed text-[#A1A1AA]">
                  Topic-wise notes and a RAG tutor grounded strictly in your lecture content.
                </p>
              </div>
              <div className="rounded-xl border border-[#27272A] bg-[#09090B] p-4">
                <p className="font-mono text-[11px] uppercase tracking-wider text-[#A3E635]">
                  3. Recall &amp; Test
                </p>
                <p className="mt-2 text-sm font-semibold text-[#FAFAFA]">
                  Flashcards &amp; Quizzes
                </p>
                <p className="mt-1 text-xs leading-relaxed text-[#A1A1AA]">
                  Spaced-repetition decks and graded assessments that surface weak topics.
                </p>
              </div>
              <div className="rounded-xl border border-[#27272A] bg-[#09090B] p-4">
                <p className="font-mono text-[11px] uppercase tracking-wider text-[#A3E635]">
                  4. Continuity
                </p>
                <p className="mt-2 text-sm font-semibold text-[#FAFAFA]">Memory &amp; Planner</p>
                <p className="mt-1 text-xs leading-relaxed text-[#A1A1AA]">
                  Geniffy remembers verified outcomes to schedule focused daily revision.
                </p>
              </div>
            </div>
          </div>
        </section>
      </ScrollReveal>

      {/* How It Works */}
      <ScrollReveal>
        <section id="how-it-works" className="mt-24 scroll-mt-24">
          <div className="mb-10 text-center">
            <h2 className="text-2xl font-bold tracking-tight text-[#FAFAFA] sm:text-3xl">
              How LectureFlow works
            </h2>
            <p className="mt-2 text-sm text-[#A1A1AA]">
              Three focused steps from raw lecture material to personalized retention.
            </p>
          </div>
          <div className="grid gap-6 md:grid-cols-3">
            {WORKFLOW_STEPS.map((item) => {
              const Icon = item.icon;
              return (
                <Card key={item.step} className="transition-colors hover:border-[#3F3F46]">
                  <CardHeader>
                    <div className="mb-3 flex items-center justify-between">
                      <div className="flex h-10 w-10 items-center justify-center rounded-lg border border-[#27272A] bg-[#18181B] text-[#A3E635]">
                        <Icon className="h-5 w-5" />
                      </div>
                      <span className="font-mono text-xs text-[#A1A1AA]">{item.step}</span>
                    </div>
                    <CardTitle>{item.title}</CardTitle>
                    <CardDescription className="pt-1 leading-relaxed">
                      {item.description}
                    </CardDescription>
                  </CardHeader>
                </Card>
              );
            })}
          </div>
        </section>
      </ScrollReveal>

      {/* Main Learning Capabilities */}
      <ScrollReveal>
        <section id="capabilities" className="mt-24 scroll-mt-24">
          <div className="mb-10 text-center">
            <h2 className="text-2xl font-bold tracking-tight text-[#FAFAFA] sm:text-3xl">
              Complete study workspace
            </h2>
            <p className="mt-2 text-sm text-[#A1A1AA]">
              Everything you need to understand, recall, and revise complex lectures.
            </p>
          </div>
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {CAPABILITIES.map((cap) => {
              const Icon = cap.icon;
              return (
                <Card key={cap.title} className="transition-colors hover:border-[#3F3F46]">
                  <CardHeader>
                    <div className="mb-2 flex h-9 w-9 items-center justify-center rounded-lg bg-[#18181B] text-[#A3E635]">
                      <Icon className="h-4 w-4" />
                    </div>
                    <CardTitle>{cap.title}</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <p className="text-sm leading-relaxed text-[#A1A1AA]">{cap.description}</p>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        </section>
      </ScrollReveal>

      {/* Geniffy-Powered Personalized Learning */}
      <ScrollReveal>
        <section
          id="geniffy-memory"
          className="mt-24 scroll-mt-24 rounded-2xl border border-[#27272A] bg-gradient-to-b from-[#18181B]/70 to-[#111114] p-8 sm:p-12"
        >
          <div className="grid items-center gap-8 md:grid-cols-2">
            <div>
              <Badge variant="accent" className="mb-4">
                Geniffy Persistent Memory
              </Badge>
              <h2 className="text-2xl font-bold tracking-tight text-[#FAFAFA] sm:text-3xl">
                An AI study partner that remembers how you learn
              </h2>
              <p className="mt-4 text-sm leading-relaxed text-[#A1A1AA] sm:text-base">
                LectureFlow maintains an isolated Geniffy memory space per learner. It records your
                explicit goals, preferred explanation style, and verified quiz outcomes—never
                unverified guesses—so future tutoring and revision plans adapt automatically.
              </p>
            </div>
            <div className="space-y-3 rounded-xl border border-[#27272A] bg-[#09090B] p-5 font-mono text-xs text-[#A1A1AA]">
              <div className="text-[#A3E635]">{"// Isolated Learner Space"}</div>
              <div>• Preference: Intuitive analogies before formal proofs</div>
              <div>• Verified Weakness: Dynamic Programming Memoization</div>
              <div>• Goal: Master CS algorithms before finals</div>
              <div className="pt-2 text-[#FAFAFA]">
                → You stay in control: inspect, forget items, or reset anytime.
              </div>
            </div>
          </div>
        </section>
      </ScrollReveal>

      {/* Privacy & Security */}
      <ScrollReveal>
        <section id="security" className="mt-24 scroll-mt-24">
          <div className="mb-10 text-center">
            <h2 className="text-2xl font-bold tracking-tight text-[#FAFAFA] sm:text-3xl">
              Privacy and security by design
            </h2>
            <p className="mt-2 text-sm text-[#A1A1AA]">
              Built with strict data isolation and transparent user controls.
            </p>
          </div>
          <div className="grid gap-5 md:grid-cols-3">
            <Card>
              <CardHeader>
                <Lock className="mb-2 h-5 w-5 text-[#A3E635]" />
                <CardTitle>Row-Level Security</CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-sm text-[#A1A1AA]">
                  Every user-owned PostgreSQL table enforces Supabase RLS so your lectures, notes,
                  and quiz history remain strictly private.
                </p>
              </CardContent>
            </Card>
            <Card>
              <CardHeader>
                <ShieldCheck className="mb-2 h-5 w-5 text-[#A3E635]" />
                <CardTitle>Server-Side Credentials</CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-sm text-[#A1A1AA]">
                  OpenAI, YouTube, and Geniffy API keys stay strictly on the server and are never
                  exposed to browser bundles.
                </p>
              </CardContent>
            </Card>
            <Card>
              <CardHeader>
                <CheckCircle2 className="mb-2 h-5 w-5 text-[#A3E635]" />
                <CardTitle>Transparent Memory Control</CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-sm text-[#A1A1AA]">
                  Inspect every stored preference and outcome in My Memory, delete individual items,
                  or trigger a full memory wipe anytime.
                </p>
              </CardContent>
            </Card>
          </div>
        </section>
      </ScrollReveal>

      {/* FAQ */}
      <ScrollReveal>
        <section id="faq" className="mx-auto mt-24 max-w-3xl scroll-mt-24">
          <div className="mb-8 text-center">
            <h2 className="text-2xl font-bold tracking-tight text-[#FAFAFA] sm:text-3xl">
              Frequently asked questions
            </h2>
          </div>
          <div className="space-y-3">
            {FAQS.map((item) => (
              <details
                key={item.q}
                className="group rounded-xl border border-[#27272A] bg-[#111114] px-5 py-4"
              >
                <summary className="flex cursor-pointer list-none items-center justify-between gap-4 text-sm font-medium text-[#FAFAFA]">
                  <span>{item.q}</span>
                  <ChevronDown className="h-4 w-4 shrink-0 text-[#A1A1AA] transition-transform group-open:rotate-180" />
                </summary>
                <p className="mt-3 text-sm leading-relaxed text-[#A1A1AA]">{item.a}</p>
              </details>
            ))}
          </div>
        </section>
      </ScrollReveal>

      {/* Final Call to Action */}
      <ScrollReveal>
        <section className="mt-24 text-center">
          <h2 className="text-2xl font-bold tracking-tight text-[#FAFAFA] sm:text-3xl">
            Ready to build lasting retention?
          </h2>
          <p className="mt-3 text-sm text-[#A1A1AA]">
            Open the LectureFlow workspace to import your first lecture and start studying.
          </p>
          <div className="mt-8 flex flex-wrap items-center justify-center gap-4">
            <Button size="lg" asChild>
              <Link href="/signup">
                Create free account
                <ArrowRight className="h-4 w-4" />
              </Link>
            </Button>
            <Button size="lg" variant="secondary" asChild>
              <Link href="/dashboard">Open Dashboard</Link>
            </Button>
          </div>
        </section>
      </ScrollReveal>
    </div>
  );
}
