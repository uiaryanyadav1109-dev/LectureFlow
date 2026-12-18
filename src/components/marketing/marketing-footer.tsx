import Link from "next/link";
import { Sparkles } from "lucide-react";

export function MarketingFooter() {
  return (
    <footer className="border-t border-[#27272A] bg-[#09090B]">
      <div className="mx-auto flex max-w-6xl flex-col items-start justify-between gap-6 px-4 py-10 sm:flex-row sm:items-center sm:px-6">
        <div className="flex items-center gap-2 text-sm text-[#A1A1AA]">
          <Sparkles className="h-4 w-4 shrink-0 text-[#A3E635]" />
          <span className="font-medium text-[#FAFAFA]">LectureFlow</span>
          <span>— Turn lectures into lasting knowledge.</span>
        </div>
        <nav
          aria-label="Footer Navigation"
          className="flex flex-wrap items-center gap-x-6 gap-y-2 text-xs text-[#A1A1AA]"
        >
          <Link href="#how-it-works" className="hover:text-[#FAFAFA]">
            How it works
          </Link>
          <Link href="#capabilities" className="hover:text-[#FAFAFA]">
            Capabilities
          </Link>
          <Link href="#security" className="hover:text-[#FAFAFA]">
            Security
          </Link>
          <Link href="#faq" className="hover:text-[#FAFAFA]">
            FAQ
          </Link>
          <Link href="/login" className="hover:text-[#FAFAFA]">
            Sign in
          </Link>
          <Link href="/signup" className="hover:text-[#FAFAFA]">
            Sign up
          </Link>
          <Link href="/dashboard" className="text-[#A3E635] hover:underline">
            Dashboard
          </Link>
        </nav>
      </div>
    </footer>
  );
}
