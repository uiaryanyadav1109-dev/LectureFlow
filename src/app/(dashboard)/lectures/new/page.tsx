import { LectureImportWizard } from "@/components/lectures/LectureImportWizard";
import { PageHeader } from "@/components/ui/page-header";
import { requireUser } from "@/lib/auth/session";

export default async function NewLecturePage() {
  await requireUser();

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <PageHeader
        title="Import Lecture"
        description="Attach YouTube metadata and upload a transcript or paste your lecture notes."
        breadcrumbs={[
          { label: "Overview", href: "/dashboard" },
          { label: "My Lectures", href: "/lectures" },
          { label: "Import" },
        ]}
      />
      <LectureImportWizard />
    </div>
  );
}
