import { Settings } from "lucide-react";
import { SectionPlaceholder } from "@/components/shared/section-placeholder";

export default function SettingsPage() {
  return (
    <SectionPlaceholder
      title="Settings"
      description="Configure explanation style, difficulty level, learning goals, and account controls."
      emptyTitle="Preference controls coming in a later phase"
      emptyDescription="Learner preferences and Geniffy memory sync settings will be available here."
      icon={Settings}
    />
  );
}
