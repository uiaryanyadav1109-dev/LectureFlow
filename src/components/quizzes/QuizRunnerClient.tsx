"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { ArrowLeft, ArrowRight, CheckCircle2, Clock, Flag, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Textarea } from "@/components/ui/textarea";

export interface QuizQuestionPublic {
  id: string;
  question_index: number;
  question_type: "mcq" | "multi_select" | "true_false" | "short_answer" | "conceptual";
  prompt: string;
  options: string[] | null;
  difficulty: string;
  topic_tag: string;
  marks: number;
}

export function QuizRunnerClient({
  quiz,
  questions,
}: {
  quiz: { id: string; title: string; time_limit_seconds: number | null };
  questions: QuizQuestionPublic[];
}) {
  const router = useRouter();
  const [attemptId, setAttemptId] = React.useState<string | null>(null);
  const [starting, setStarting] = React.useState(false);
  const [submitting, setSubmitting] = React.useState(false);
  const [confirmOpen, setConfirmOpen] = React.useState(false);
  const [currentIdx, setCurrentIdx] = React.useState(0);
  const [answers, setAnswers] = React.useState<Record<string, string | string[]>>({});
  const [flagged, setFlagged] = React.useState<string[]>([]);
  const [secondsLeft, setSecondsLeft] = React.useState<number | null>(quiz.time_limit_seconds);

  const handleSubmit = React.useCallback(async () => {
    if (!attemptId || submitting) return;
    setSubmitting(true);
    try {
      const payloadAnswers = questions.map((q) => ({
        questionId: q.id,
        userAnswer: answers[q.id] ?? null,
      }));
      const res = await fetch(`/api/quiz-attempts/${attemptId}/submit`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ answers: payloadAnswers, flaggedQuestions: flagged }),
      });
      const payload = await res.json().catch(() => null);
      if (!res.ok) {
        toast.error(payload?.error?.message ?? "Unable to submit quiz.");
        return;
      }
      toast.success("Quiz submitted and graded!");
      router.push(`/quizzes/attempts/${attemptId}`);
      router.refresh();
    } finally {
      setSubmitting(false);
      setConfirmOpen(false);
    }
  }, [attemptId, submitting, questions, answers, flagged, router]);

  React.useEffect(() => {
    if (!attemptId || secondsLeft === null) return;
    const t = setInterval(() => {
      setSecondsLeft((s) => {
        if (s === null) return null;
        if (s <= 1) {
          clearInterval(t);
          void handleSubmit();
          return 0;
        }
        return s - 1;
      });
    }, 1000);
    return () => clearInterval(t);
  }, [attemptId, secondsLeft, handleSubmit]);

  async function handleStart() {
    setStarting(true);
    try {
      const res = await fetch(`/api/quizzes/${quiz.id}/attempts`, { method: "POST" });
      const payload = await res.json().catch(() => null);
      if (!res.ok) {
        toast.error(payload?.error?.message ?? "Unable to start quiz.");
        return;
      }
      setAttemptId(payload.data.attempt.id);
    } finally {
      setStarting(false);
    }
  }

  if (!attemptId) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>{quiz.title}</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4 text-sm text-[#A1A1AA]">
          <p>{questions.length} questions • Answers are evaluated server-side upon submission.</p>
          {quiz.time_limit_seconds && (
            <p className="flex items-center gap-2 text-[#FAFAFA]">
              <Clock className="h-4 w-4 text-[#A3E635]" />
              Time limit: {Math.round(quiz.time_limit_seconds / 60)} minutes
            </p>
          )}
          <Button onClick={handleStart} disabled={starting}>
            {starting ? <Loader2 className="h-4 w-4 animate-spin" /> : "Start Quiz Attempt"}
          </Button>
        </CardContent>
      </Card>
    );
  }

  const q = questions[currentIdx];
  const currentVal = answers[q.id];
  const unansweredCount = questions.filter((item) => {
    const v = answers[item.id];
    return !v || (Array.isArray(v) && v.length === 0);
  }).length;

  function toggleMulti(option: string) {
    const prev = Array.isArray(currentVal) ? currentVal : [];
    const next = prev.includes(option) ? prev.filter((o) => o !== option) : [...prev, option];
    setAnswers((a) => ({ ...a, [q.id]: next }));
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-1.5">
          {questions.map((item, idx) => {
            const hasAns =
              Boolean(answers[item.id]) &&
              (!Array.isArray(answers[item.id]) || (answers[item.id] as string[]).length > 0);
            const isFlagged = flagged.includes(item.id);
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setCurrentIdx(idx)}
                className={`h-8 w-8 rounded-md border font-mono text-xs transition ${
                  idx === currentIdx
                    ? "border-[#A3E635] bg-[#A3E635] text-[#09090B] font-bold"
                    : isFlagged
                      ? "border-[#F59E0B] bg-[#F59E0B]/15 text-[#F59E0B]"
                      : hasAns
                        ? "border-[#22C55E]/40 bg-[#22C55E]/10 text-[#22C55E]"
                        : "border-[#27272A] bg-[#18181B] text-[#A1A1AA]"
                }`}
              >
                {idx + 1}
              </button>
            );
          })}
        </div>

        {secondsLeft !== null && (
          <Badge variant={secondsLeft < 60 ? "danger" : "outline"} className="font-mono">
            <Clock className="mr-1.5 h-3.5 w-3.5" />
            {Math.floor(secondsLeft / 60)}:{String(secondsLeft % 60).padStart(2, "0")}
          </Badge>
        )}
      </div>

      <Card>
        <CardHeader>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex gap-2">
              <Badge variant="accent">{q.topic_tag}</Badge>
              <Badge variant="outline">{q.question_type.replace("_", " ")}</Badge>
              <Badge variant="outline">{q.marks} pt</Badge>
            </div>
            <Button
              size="sm"
              variant={flagged.includes(q.id) ? "secondary" : "ghost"}
              onClick={() =>
                setFlagged((f) => (f.includes(q.id) ? f.filter((id) => id !== q.id) : [...f, q.id]))
              }
            >
              <Flag className="h-3.5 w-3.5" />
              {flagged.includes(q.id) ? "Flagged" : "Mark for review"}
            </Button>
          </div>
          <CardTitle className="pt-3 text-lg leading-snug">{q.prompt}</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          {q.options && q.options.length > 0 ? (
            q.options.map((opt) => {
              const selected =
                q.question_type === "multi_select"
                  ? Array.isArray(currentVal) && currentVal.includes(opt)
                  : currentVal === opt;
              return (
                <button
                  key={opt}
                  type="button"
                  onClick={() =>
                    q.question_type === "multi_select"
                      ? toggleMulti(opt)
                      : setAnswers((a) => ({ ...a, [q.id]: opt }))
                  }
                  className={`flex w-full items-center justify-between rounded-lg border px-4 py-3 text-left text-sm transition ${
                    selected
                      ? "border-[#A3E635] bg-[#A3E635]/10 text-[#FAFAFA]"
                      : "border-[#27272A] bg-[#18181B] text-[#A1A1AA] hover:text-[#FAFAFA]"
                  }`}
                >
                  <span>{opt}</span>
                  {selected && <CheckCircle2 className="h-4 w-4 text-[#A3E635]" />}
                </button>
              );
            })
          ) : (
            <Textarea
              rows={4}
              value={typeof currentVal === "string" ? currentVal : ""}
              onChange={(e) => setAnswers((a) => ({ ...a, [q.id]: e.target.value }))}
              placeholder="Write your answer..."
            />
          )}
        </CardContent>
      </Card>

      <div className="flex items-center justify-between">
        <div className="flex gap-2">
          <Button
            variant="outline"
            disabled={currentIdx === 0}
            onClick={() => setCurrentIdx((i) => i - 1)}
          >
            <ArrowLeft className="h-4 w-4" />
            Previous
          </Button>
          <Button
            variant="outline"
            disabled={currentIdx + 1 >= questions.length}
            onClick={() => setCurrentIdx((i) => i + 1)}
          >
            Next
            <ArrowRight className="h-4 w-4" />
          </Button>
        </div>

        <Dialog open={confirmOpen} onOpenChange={setConfirmOpen}>
          <DialogTrigger asChild>
            <Button>Submit Quiz</Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Submit quiz attempt?</DialogTitle>
              <DialogDescription>
                {unansweredCount > 0
                  ? `You still have ${unansweredCount} unanswered question(s).`
                  : "All questions answered."}{" "}
                Once submitted, answers cannot be changed.
              </DialogDescription>
            </DialogHeader>
            <DialogFooter>
              <Button variant="outline" onClick={() => setConfirmOpen(false)} disabled={submitting}>
                Review
              </Button>
              <Button onClick={handleSubmit} disabled={submitting}>
                {submitting ? <Loader2 className="h-4 w-4 animate-spin" /> : "Confirm Submit"}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>
    </div>
  );
}
