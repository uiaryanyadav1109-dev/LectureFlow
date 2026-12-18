import Link from "next/link";
import { Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

export default function AuthPlaceholderPage() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-[#09090B] px-4">
      <Card className="w-full max-w-md">
        <CardHeader>
          <div className="mb-3 flex items-center gap-2">
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#A3E635] text-[#09090B]">
              <Sparkles className="h-4 w-4" />
            </span>
            <span className="text-base font-semibold">LectureFlow</span>
          </div>
          <CardTitle>Authentication</CardTitle>
          <CardDescription>
            Supabase authentication is scheduled for a subsequent implementation phase.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Button asChild className="w-full">
            <Link href="/dashboard">Continue to Dashboard Shell</Link>
          </Button>
        </CardContent>
      </Card>
    </div>
  );
}
