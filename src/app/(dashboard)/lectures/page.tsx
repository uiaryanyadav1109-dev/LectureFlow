import Link from "next/link";
import { PlusCircle } from "lucide-react";
import { LectureList } from "@/components/lectures/LectureList";
import { Button } from "@/components/ui/button";
import { PageHeader } from "@/components/ui/page-header";
import { requireUser } from "@/lib/auth/session";
import { listUserLectures } from "@/services/lectures/lecture.service";

export default async function LecturesPage() {
  const user = await requireUser();
  const lectures = await listUserLectures(user.id);

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <PageHeader
        title="My Lectures"
        description="Import YouTube lectures, upload .txt/.srt/.vtt transcripts, or paste study notes."
        breadcrumbs={[{ label: "Overview", href: "/dashboard" }, { label: "My Lectures" }]}
        actions={
          <Button asChild>
            <Link href="/lectures/new">
              <PlusCircle className="h-4 w-4" />
              Import Lecture
            </Link>
          </Button>
        }
      />
      <LectureList initialLectures={lectures} />
    </div>
  );
}
