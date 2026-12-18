import { RevisionPlannerClient } from "@/components/revision/RevisionPlannerClient";
import { requireUser } from "@/lib/auth/session";
import { getRevisionPlanView } from "@/services/revision/revision.service";

export default async function RevisionPlannerPage() {
  const user = await requireUser("/revision");
  const initialPlan = await getRevisionPlanView(user.id);

  return <RevisionPlannerClient initialPlan={initialPlan} />;
}
