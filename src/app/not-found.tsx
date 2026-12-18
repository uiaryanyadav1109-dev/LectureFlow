import Link from "next/link";
import { FileQuestion } from "lucide-react";
import { Button } from "@/components/ui/button";

export default function NotFound() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-[#09090B] px-4 text-center text-[#FAFAFA]">
      <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-xl border border-[#27272A] bg-[#111114] text-[#A3E635]">
        <FileQuestion className="h-6 w-6" />
      </div>
      <h1 className="text-2xl font-bold tracking-tight">Page not found</h1>
      <p className="mt-2 max-w-md text-sm text-[#A1A1AA]">
        The page you are looking for does not exist or has been moved.
      </p>
      <div className="mt-6 flex items-center gap-3">
        <Button asChild>
          <Link href="/">Back to Home</Link>
        </Button>
        <Button variant="secondary" asChild>
          <Link href="/dashboard">Open Dashboard</Link>
        </Button>
      </div>
    </div>
  );
}
