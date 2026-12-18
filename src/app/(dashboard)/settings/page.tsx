import { ProfileForm } from "@/components/settings/profile-form";
import { PageHeader } from "@/components/ui/page-header";
import { getCurrentProfile, requireUser } from "@/lib/auth/session";

export default async function SettingsPage() {
  const user = await requireUser();
  const profile = await getCurrentProfile();

  const fullName =
    profile?.full_name ?? (user.user_metadata?.full_name as string | undefined) ?? "";
  const avatarUrl = profile?.avatar_url ?? "";
  const createdAt = profile?.created_at ?? user.created_at;

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <PageHeader
        title="Settings"
        description="Manage your authenticated profile and workspace account."
        breadcrumbs={[{ label: "Overview", href: "/dashboard" }, { label: "Settings" }]}
      />
      <ProfileForm
        email={profile?.email ?? user.email ?? ""}
        initialFullName={fullName}
        initialAvatarUrl={avatarUrl}
        createdAt={createdAt}
      />
    </div>
  );
}
