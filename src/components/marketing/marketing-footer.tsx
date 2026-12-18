import Link from "next/link";
import { Sparkles } from "lucide-react";

export function MarketingFooter() {
  return (
    <footer className="border-t border-[#27272A] bg-[#09090B]">
      <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-4 px-4 py-8 sm:flex-row sm:px-6">
        <div className="flex items-center gap-2 text-sm text-[#A1A1AA]">
          <Sparkles className="h-4 w-4 text-[#A3E635]" />
          <span className="font-medium text-[#FAFAFA]">LectureFlow</span>
          <span>— Turn lectures into lasting knowledge.</span>
        </div>
        <div className="flex items-center gap-6 text-xs text-[#A1A1AA]">
          <Link href="#how-it-works" className="hover:text-[#FAFAFA]">
            How it works
          </Link>
          <Link href="#capabilities" className="hover:text-[#FAFAFA]">
            Capabilities
          </Link>
          <Link href="/dashboard" className="hover:text-[#FAFAFA]">
            Dashboard
          </Link>
        </div>
      </div>
    </footer>
  );
}
