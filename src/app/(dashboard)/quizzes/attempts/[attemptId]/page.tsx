import Link from "next/link";
import { notFound } from "next/navigation";
import { CheckCircle2, XCircle } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { PageHeader } from "@/components/ui/page-header";
import { requireUser } from "@/lib/auth/session";
import { getQuizAttemptResults } from "@/services/learning/quizzes.service";

export default async function QuizResultsPage({
  params,
}: {
  params: Promise<{ attemptId: string }>;
}) {
  const user = await requireUser();
  const { attemptId } = await params;
  const results = await getQuizAttemptResults(user.id, attemptId);

  if (!results) {
    notFound();
  }

  const { attempt, items } = results;
  const topicBreakdown = (attempt.topic_breakdown ?? []) as Array<{
    topic: string;
    percent: number;
    earnedMarks: number;
    totalMarks: number;
  }>;

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <PageHeader
        title="Quiz Results"
        description={`Score: ${attempt.score_percent}% (${attempt.earned_marks} / ${attempt.total_marks} marks)`}
        breadcrumbs={[
          { label: "Overview", href: "/dashboard" },
          { label: "Quizzes", href: "/quizzes" },
          { label: "Results" },
        ]}
        actions={
          <Button variant="secondary" asChild>
            <Link href={`/quizzes/${attempt.quiz_id}`}>Retake Quiz</Link>
          </Button>
        }
      />

      {topicBreakdown.length > 0 && (
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm">Topic Performance</CardTitle>
          </CardHeader>
          <CardContent className="flex flex-wrap gap-2">
            {topicBreakdown.map((tb) => (
              <Badge key={tb.topic} variant={tb.percent >= 60 ? "success" : "danger"}>
                {tb.topic}: {tb.percent}%
              </Badge>
            ))}
          </CardContent>
        </Card>
      )}

      <div className="space-y-4">
        {items.map((item, idx) => {
          const ans = item.attemptAnswer;
          const isCorrect = Boolean(ans?.is_correct);
          return (
            <Card key={item.id}>
              <CardHeader className="pb-2">
                <div className="flex items-start justify-between gap-2">
                  <CardTitle className="text-base">
                    {idx + 1}. {item.prompt}
                  </CardTitle>
                  {isCorrect ? (
                    <CheckCircle2 className="h-5 w-5 shrink-0 text-[#22C55E]" />
                  ) : (
                    <XCircle className="h-5 w-5 shrink-0 text-[#EF4444]" />
                  )}
                </div>
                <div className="flex gap-2">
                  <Badge variant="outline">{item.topic_tag}</Badge>
                  {ans?.ai_assisted && <Badge variant="accent">AI-Assisted Evaluation</Badge>}
                </div>
              </CardHeader>
              <CardContent className="space-y-2 text-sm">
                <p>
                  <span className="text-[#A1A1AA]">Your answer: </span>
                  <span className="text-[#FAFAFA]">
                    {ans?.user_answer
                      ? Array.isArray(ans.user_answer)
                        ? ans.user_answer.join(", ")
                        : String(ans.user_answer)
                      : "Unanswered"}
                  </span>
                </p>
                <p>
                  <span className="text-[#A1A1AA]">Correct answer: </span>
                  <span className="text-[#22C55E]">{item.correct_answer}</span>
                </p>
                <p className="rounded-lg border border-[#27272A] bg-[#18181B] p-3 text-xs text-[#A1A1AA]">
                  {ans?.feedback || item.explanation}
                </p>
              </CardContent>
            </Card>
          );
        })}
      </div>
    </div>
  );
}
