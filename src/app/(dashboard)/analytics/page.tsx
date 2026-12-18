import { BarChart3 } from "lucide-react";
import { SectionPlaceholder } from "@/components/shared/section-placeholder";

export default function AnalyticsPage() {
  return (
    <SectionPlaceholder
      title="Learning Analytics"
      description="Topic mastery distribution, quiz performance trends, and study consistency."
      emptyTitle="No analytics data yet"
      emptyDescription="Real mastery metrics will populate here after you complete lecture quizzes."
      icon={BarChart3}
    />
  );
}
