import { CheckSquare } from "lucide-react";
import { SectionPlaceholder } from "@/components/shared/section-placeholder";

export default function QuizzesPage() {
  return (
    <SectionPlaceholder
      title="Quizzes"
      description="MCQ and conceptual assessments with detailed explanations."
      emptyTitle="No quizzes available yet"
      emptyDescription="Quiz generation, grading, and mastery updates will be implemented in a later phase."
      icon={CheckSquare}
    />
  );
}
