import { cn } from "@/lib/utils/cn";

export interface BrandLogoProps {
  variant?: "light" | "dark" | "icon";
  size?: "sm" | "md" | "lg";
  showWordmark?: boolean;
  className?: string;
}

const ICON_SIZES = {
  sm: "h-7 w-7",
  md: "h-8 w-8",
  lg: "h-10 w-10",
} as const;

const TEXT_SIZES = {
  sm: "text-sm",
  md: "text-base",
  lg: "text-xl",
} as const;

export function BrandLogo({
  variant = "light",
  size = "md",
  showWordmark = variant !== "icon",
  className,
}: BrandLogoProps) {
  const isDarkText = variant === "dark";

  return (
    <span
      className={cn("inline-flex shrink-0 items-center gap-2.5 select-none", className)}
      aria-label={showWordmark ? undefined : "LectureFlow"}
    >
      <svg
        viewBox="0 0 64 64"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className={cn("shrink-0 rounded-lg", ICON_SIZES[size])}
        aria-hidden="true"
      >
        <rect width="64" height="64" rx="14" fill="#09090B" stroke="#27272A" strokeWidth="2" />
        <path
          d="M17 24C19.5 14.5 29 10.5 40 13.5"
          stroke="#A3E635"
          strokeWidth="2.75"
          strokeLinecap="round"
          opacity="0.9"
        />
        <path
          d="M21 17V47H43"
          stroke="#FAFAFA"
          strokeWidth="5.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <path d="M31 23L45 31L31 39V23Z" fill="#A3E635" />
      </svg>

      {showWordmark && (
        <span
          className={cn(
            "font-bold tracking-tight leading-none",
            TEXT_SIZES[size],
            isDarkText ? "text-[#09090B]" : "text-[#FAFAFA]"
          )}
        >
          Lecture<span className={isDarkText ? "text-[#65A30D]" : "text-[#A3E635]"}>Flow</span>
        </span>
      )}
    </span>
  );
}
