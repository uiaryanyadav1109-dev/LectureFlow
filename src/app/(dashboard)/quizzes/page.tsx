import Link from "next/link";
import { CheckSquare } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { PageHeader } from "@/components/ui/page-header";
import { requireUser } from "@/lib/auth/session";
import { listQuizzes } from "@/services/learning/quizzes.service";

export default async function QuizzesPage() {
  const user = await requireUser();
  const quizzes = await listQuizzes(user.id);

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <PageHeader
        title="Quizzes"
        description="Assess comprehension with server-side graded MCQ and conceptual quizzes."
        breadcrumbs={[{ label: "Overview", href: "/dashboard" }, { label: "Quizzes" }]}
      />

      {quizzes.length === 0 ? (
        <EmptyState
          icon={CheckSquare}
          title="No quizzes generated yet"
          description="Open an imported lecture and click 'Generate Quiz' to create an assessment."
          action={
            <Button variant="secondary" asChild>
              <Link href="/lectures">Go to My Lectures</Link>
            </Button>
          }
        />
      ) : (
        <div className="grid gap-4 sm:grid-cols-2">
          {quizzes.map((quiz) => (
            <Card key={quiz.id}>
              <CardHeader className="pb-2">
                <div className="flex items-start justify-between gap-2">
                  <CardTitle className="text-base">{quiz.title}</CardTitle>
                  <Badge variant="accent">{quiz.question_count} questions</Badge>
                </div>
              </CardHeader>
              <CardContent className="flex items-center justify-between pt-2">
                <span className="text-xs text-[#A1A1AA]">
                  Difficulty: {quiz.difficulty} • {new Date(quiz.created_at).toLocaleDateString()}
                </span>
                <Button size="sm" asChild>
                  <Link href={`/quizzes/${quiz.id}`}>Take Quiz</Link>
                </Button>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
