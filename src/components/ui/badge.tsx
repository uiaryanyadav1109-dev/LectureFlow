import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils/cn";

const badgeVariants = cva(
  "inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-medium transition-colors",
  {
    variants: {
      variant: {
        default: "border-[#27272A] bg-[#18181B] text-[#FAFAFA]",
        accent: "border-[#A3E635]/30 bg-[#A3E635]/10 text-[#A3E635]",
        success: "border-[#22C55E]/30 bg-[#22C55E]/10 text-[#22C55E]",
        warning: "border-[#F59E0B]/30 bg-[#F59E0B]/10 text-[#F59E0B]",
        danger: "border-[#EF4444]/30 bg-[#EF4444]/10 text-[#EF4444]",
        outline: "border-[#27272A] bg-transparent text-[#A1A1AA]",
      },
    },
    defaultVariants: {
      variant: "default",
    },
  }
);

export interface BadgeProps
  extends React.HTMLAttributes<HTMLDivElement>,
    VariantProps<typeof badgeVariants> {}

function Badge({ className, variant, ...props }: BadgeProps) {
  return <div className={cn(badgeVariants({ variant }), className)} {...props} />;
}

export { Badge, badgeVariants };
