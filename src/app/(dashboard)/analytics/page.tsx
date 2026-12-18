import { AnalyticsClient } from "@/components/analytics/AnalyticsClient";
import { requireUser } from "@/lib/auth/session";
import { getAnalyticsDashboardData } from "@/services/analytics/analytics.service";

export default async function AnalyticsPage() {
  const user = await requireUser("/analytics");
  const initialData = await getAnalyticsDashboardData(user.id, {
    range: "30d",
    timeZone: "UTC",
  });

  return <AnalyticsClient initialData={initialData} />;
}
