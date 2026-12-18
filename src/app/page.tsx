import Link from "next/link";
import { Brain, BookOpen, Sparkles, Layers, ArrowRight, ShieldCheck } from "lucide-react";

export default function LandingPage() {
  return (
    <div className="min-h-screen bg-[#09090B] text-[#FAFAFA]">
      <header className="border-b border-[#27272A] bg-[#09090B]/80 backdrop-blur-md">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-6 py-4">
          <Link href="/" className="flex items-center gap-2.5">
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#A3E635] text-[#09090B]">
              <Sparkles className="h-4 w-4" />
            </span>
            <span className="text-lg font-semibold tracking-tight">LectureFlow</span>
          </Link>
          <div className="flex items-center gap-3">
            <Link
              href="/login"
              className="rounded-lg px-4 py-2 text-sm font-medium text-[#A1A1AA] transition hover:text-[#FAFAFA]"
            >
              Sign in
            </Link>
            <Link
              href="/signup"
              className="rounded-lg bg-[#A3E635] px-4 py-2 text-sm font-semibold text-[#09090B] transition hover:brightness-110"
            >
              Get Started
            </Link>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-6 py-20">
        <div className="mx-auto max-w-3xl text-center">
          <div className="mb-6 inline-flex items-center gap-2 rounded-full border border-[#27272A] bg-[#111114] px-3.5 py-1.5 text-xs font-medium text-[#A3E635]">
            <Brain className="h-3.5 w-3.5" />
            Powered by Geniffy Persistent Learner Memory
          </div>
          <h1 className="text-4xl font-bold tracking-tight sm:text-6xl">
            Turn lectures into{" "}
            <span className="text-[#A3E635]">lasting knowledge.</span>
          </h1>
          <p className="mt-6 text-lg leading-relaxed text-[#A1A1AA]">
            Transform educational YouTube lectures, transcripts, and notes into
            structured study kits, active-recall quizzes, and grounded AI tutoring
            that remembers your weak topics and learning style across every session.
          </p>
          <div className="mt-10 flex flex-wrap items-center justify-center gap-4">
            <Link
              href="/signup"
              className="inline-flex items-center gap-2 rounded-xl bg-[#A3E635] px-6 py-3 text-sm font-semibold text-[#09090B] transition hover:brightness-110"
            >
              Start Learning Free
              <ArrowRight className="h-4 w-4" />
            </Link>
            <Link
              href="/dashboard"
              className="inline-flex items-center gap-2 rounded-xl border border-[#27272A] bg-[#111114] px-6 py-3 text-sm font-medium text-[#FAFAFA] transition hover:bg-[#18181B]"
            >
              Open Dashboard
            </Link>
          </div>
        </div>

        <section className="mt-24 grid gap-6 md:grid-cols-3">
          <div className="rounded-xl border border-[#27272A] bg-[#111114] p-6">
            <div className="mb-4 flex h-10 w-10 items-center justify-center rounded-lg bg-[#18181B] text-[#A3E635]">
              <BookOpen className="h-5 w-5" />
            </div>
            <h2 className="text-base font-semibold">Grounded Study Kits</h2>
            <p className="mt-2 text-sm leading-relaxed text-[#A1A1AA]">
              Import YouTube metadata with .srt, .vtt, .txt transcripts or pasted notes
              to generate topic-wise notes, definitions, flashcards, and quizzes.
            </p>
          </div>

          <div className="rounded-xl border border-[#27272A] bg-[#111114] p-6">
            <div className="mb-4 flex h-10 w-10 items-center justify-center rounded-lg bg-[#18181B] text-[#A3E635]">
              <Layers className="h-5 w-5" />
            </div>
            <h2 className="text-base font-semibold">Cross-Session Geniffy Memory</h2>
            <p className="mt-2 text-sm leading-relaxed text-[#A1A1AA]">
              Every verified quiz result and explanation preference persists in your
              isolated Geniffy memory space to personalize future tutoring and revision.
            </p>
          </div>

          <div className="rounded-xl border border-[#27272A] bg-[#111114] p-6">
            <div className="mb-4 flex h-10 w-10 items-center justify-center rounded-lg bg-[#18181B] text-[#A3E635]">
              <ShieldCheck className="h-5 w-5" />
            </div>
            <h2 className="text-base font-semibold">Transparent Memory Control</h2>
            <p className="mt-2 text-sm leading-relaxed text-[#A1A1AA]">
              Inspect exactly what LectureFlow remembers about your goals and mastery,
              forget individual memories, or erase your space at any time.
            </p>
          </div>
        </section>
      </main>
    </div>
  );
}
