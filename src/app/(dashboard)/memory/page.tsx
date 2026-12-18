import { MemoryOverview } from "@/components/memory/MemoryOverview";
import { PageHeader } from "@/components/ui/page-header";
import { requireUser } from "@/lib/auth/session";
import { getMemoryOverview } from "@/services/memory/memory-management.service";

export default async function MemoryPage() {
  const user = await requireUser();
  const overview = await getMemoryOverview(user.id);

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <PageHeader
        title="My Memory"
        description="Inspect what LectureFlow remembers in your isolated Geniffy space, update preferences, or forget items anytime."
        breadcrumbs={[{ label: "Overview", href: "/dashboard" }, { label: "My Memory" }]}
      />
      <MemoryOverview initialData={overview} />
    </div>
  );
}
