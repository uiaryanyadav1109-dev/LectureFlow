import Link from "next/link";
import type { LucideIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { PageHeader } from "@/components/ui/page-header";

interface SectionPlaceholderProps {
  title: string;
  description: string;
  emptyTitle: string;
  emptyDescription: string;
  icon: LucideIcon;
}

export function SectionPlaceholder({
  title,
  description,
  emptyTitle,
  emptyDescription,
  icon,
}: SectionPlaceholderProps) {
  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <PageHeader
        title={title}
        description={description}
        breadcrumbs={[{ label: "Overview", href: "/dashboard" }, { label: title }]}
      />
      <EmptyState
        icon={icon}
        title={emptyTitle}
        description={emptyDescription}
        action={
          <Button variant="secondary" size="sm" asChild>
            <Link href="/dashboard">Back to Overview</Link>
          </Button>
        }
      />
    </div>
  );
}
