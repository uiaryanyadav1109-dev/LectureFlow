import Link from "next/link";
import {
  ArrowRight,
  BookOpen,
  Brain,
  CalendarClock,
  CheckSquare,
  Layers,
  MessageSquare,
  ShieldCheck,
  Upload,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

const WORKFLOW_STEPS = [
  {
    step: "01",
    title: "Import a lecture",
    description:
      "Add a YouTube lecture URL for metadata, upload .txt, .srt, or .vtt transcripts, or paste your own lecture notes.",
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
      "Verified quiz outcomes, weak topics, and study preferences persist in your isolated Geniffy space to guide future revision.",
    icon: Brain,
  },
];

const CAPABILITIES = [
  {
    title: "Topic-Wise Notes & Summaries",
    description:
      "Detailed overviews paired with concise revision sheets, key definitions, and lecture examples.",
    icon: BookOpen,
  },
  {
    title: "Interactive Flashcards",
    description:
      "Active-recall card decks tagged by topic and difficulty to reinforce core concepts.",
    icon: Layers,
  },
  {
    title: "MCQ & Conceptual Quizzes",
    description:
      "Test understanding with detailed explanations and automatic weak-topic detection.",
    icon: CheckSquare,
  },
  {
    title: "Grounded AI Tutor",
    description:
      "Ask questions answered from lecture segments with timestamp references and clear context boundaries.",
    icon: MessageSquare,
  },
  {
    title: "Adaptive Revision Planner",
    description:
      "Prioritized review tasks driven by verified quiz performance rather than guesswork.",
    icon: CalendarClock,
  },
  {
    title: "Transparent Memory Controls",
    description:
      "Inspect stored learning preferences and verified outcomes, or forget any item on demand.",
    icon: ShieldCheck,
  },
];

export default function LandingPage() {
  return (
    <div className="mx-auto max-w-6xl px-4 py-16 sm:px-6 sm:py-24">
      {/* Hero */}
      <section className="mx-auto max-w-3xl text-center">
        <Badge variant="accent" className="mb-6 px-3 py-1">
          Geniffy Persistent Learner Memory
        </Badge>
        <h1 className="text-4xl font-bold tracking-tight text-[#FAFAFA] sm:text-6xl">
          Turn every lecture into{" "}
          <span className="text-[#A3E635]">lasting knowledge.</span>
        </h1>
        <p className="mt-6 text-base leading-relaxed text-[#A1A1AA] sm:text-lg">
          Transform educational lectures into smart notes, interactive flashcards,
          quizzes and personalized revision experiences.
        </p>
        <div className="mt-10 flex flex-wrap items-center justify-center gap-4">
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

      {/* Product Introduction */}
      <section className="mt-20 rounded-2xl border border-[#27272A] bg-[#111114] p-8 sm:p-10">
        <div className="mx-auto max-w-3xl text-center">
          <h2 className="text-2xl font-semibold tracking-tight text-[#FAFAFA]">
            Built for active retention, not passive watching
          </h2>
          <p className="mt-3 text-sm leading-relaxed text-[#A1A1AA] sm:text-base">
            Most study tools treat every session as a blank slate. LectureFlow connects
            your lecture transcripts, structured notes, and quiz outcomes into one
            continuous learning loop—so every study session builds on the last.
          </p>
        </div>
      </section>

      {/* How It Works */}
      <section id="how-it-works" className="mt-24 scroll-mt-24">
        <div className="mb-10 text-center">
          <h2 className="text-2xl font-bold tracking-tight text-[#FAFAFA] sm:text-3xl">
            How LectureFlow works
          </h2>
          <p className="mt-2 text-sm text-[#A1A1AA]">
            Three focused steps from raw lecture material to personalized mastery.
          </p>
        </div>
        <div className="grid gap-6 md:grid-cols-3">
          {WORKFLOW_STEPS.map((item) => {
            const Icon = item.icon;
            return (
              <Card key={item.step}>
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

      {/* Main Learning Capabilities */}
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
              <Card key={cap.title}>
                <CardHeader>
                  <div className="mb-2 flex h-9 w-9 items-center justify-center rounded-lg bg-[#18181B] text-[#A3E635]">
                    <Icon className="h-4 w-4" />
                  </div>
                  <CardTitle>{cap.title}</CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="text-sm leading-relaxed text-[#A1A1AA]">
                    {cap.description}
                  </p>
                </CardContent>
              </Card>
            );
          })}
        </div>
      </section>

      {/* Geniffy-Powered Personalized Learning */}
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
              LectureFlow maintains an isolated Geniffy memory space per learner. It
              records your explicit goals, preferred explanation style, and verified
              quiz outcomes—never unverified guesses—so future tutoring and revision
              plans adapt automatically.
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

      {/* Final Call to Action */}
      <section className="mt-24 text-center">
        <h2 className="text-2xl font-bold tracking-tight text-[#FAFAFA] sm:text-3xl">
          Ready to build lasting retention?
        </h2>
        <p className="mt-3 text-sm text-[#A1A1AA]">
          Open the LectureFlow workspace to explore the dashboard and study architecture.
        </p>
        <div className="mt-8">
          <Button size="lg" asChild>
            <Link href="/dashboard">
              Start learning
              <ArrowRight className="h-4 w-4" />
            </Link>
          </Button>
        </div>
      </section>
    </div>
  );
}
