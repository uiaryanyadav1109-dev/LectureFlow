import * as React from "react";
import type { LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils/cn";

interface EmptyStateProps {
  icon: LucideIcon;
  title: string;
  description: string;
  action?: React.ReactNode;
  className?: string;
}

export function EmptyState({
  icon: Icon,
  title,
  description,
  action,
  className,
}: EmptyStateProps) {
  return (
    <div
      className={cn(
        "flex flex-col items-center justify-center rounded-xl border border-dashed border-[#27272A] bg-[#111114]/60 px-6 py-10 text-center",
        className
      )}
    >
      <div className="mb-3 flex h-10 w-10 items-center justify-center rounded-lg border border-[#27272A] bg-[#18181B] text-[#A3E635]">
        <Icon className="h-5 w-5" />
      </div>
      <h3 className="text-sm font-semibold text-[#FAFAFA]">{title}</h3>
      <p className="mt-1 max-w-sm text-sm text-[#A1A1AA]">{description}</p>
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}
