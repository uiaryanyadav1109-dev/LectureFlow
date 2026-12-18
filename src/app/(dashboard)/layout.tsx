import { DashboardShell } from "@/components/layout/dashboard-shell";
import { getCurrentProfile, requireUser } from "@/lib/auth/session";

export default async function DashboardLayout({ children }: { children: React.ReactNode }) {
  const user = await requireUser();
  const profile = await getCurrentProfile();

  const displayName =
    profile?.full_name ?? (user.user_metadata?.full_name as string | undefined) ?? "Learner";
  const email = profile?.email ?? user.email ?? "";
  const avatarUrl = profile?.avatar_url ?? null;

  return (
    <DashboardShell user={{ displayName, email, avatarUrl }}>{children}</DashboardShell>
  );
}
