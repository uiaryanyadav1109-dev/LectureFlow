import Link from "next/link";
import { notFound } from "next/navigation";
import { QuizRunnerClient, type QuizQuestionPublic } from "@/components/quizzes/QuizRunnerClient";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { PageHeader } from "@/components/ui/page-header";
import { requireUser } from "@/lib/auth/session";
import { getQuizForTaking } from "@/services/learning/quizzes.service";

export default async function QuizTakePage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const user = await requireUser();
  const { id } = await params;
  const data = await getQuizForTaking(user.id, id);

  if (!data) {
    notFound();
  }

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <PageHeader
        title={data.quiz.title}
        description={`${data.questions.length} questions • Difficulty: ${data.quiz.difficulty}`}
        breadcrumbs={[
          { label: "Overview", href: "/dashboard" },
          { label: "Quizzes", href: "/quizzes" },
          { label: data.quiz.title },
        ]}
      />

      <QuizRunnerClient
        quiz={data.quiz}
        questions={data.questions as QuizQuestionPublic[]}
      />

      {data.attempts.filter((a) => a.status === "submitted").length > 0 && (
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm">Previous Attempts</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2">
            {data.attempts
              .filter((a) => a.status === "submitted")
              .map((att) => (
                <div
                  key={att.id}
                  className="flex items-center justify-between rounded-lg border border-[#27272A] bg-[#18181B] px-3 py-2 text-xs"
                >
                  <span>{new Date(att.completed_at).toLocaleString()}</span>
                  <div className="flex items-center gap-3">
                    <Badge variant={att.score_percent >= 60 ? "success" : "danger"}>
                      {att.score_percent}% ({att.earned_marks}/{att.total_marks})
                    </Badge>
                    <Link
                      href={`/quizzes/attempts/${att.id}`}
                      className="text-[#A3E635] hover:underline"
                    >
                      View Results
                    </Link>
                  </div>
                </div>
              ))}
          </CardContent>
        </Card>
      )}
    </div>
  );
}
