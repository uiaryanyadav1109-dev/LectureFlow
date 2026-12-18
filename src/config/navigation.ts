export interface NavItem {
  title: string;
  href: string;
  icon:
    | "layout-dashboard"
    | "book-open"
    | "layers"
    | "check-square"
    | "message-square"
    | "calendar-clock"
    | "bar-chart-3"
    | "brain"
    | "settings";
}

export const dashboardNavItems: NavItem[] = [
  { title: "Overview", href: "/dashboard", icon: "layout-dashboard" },
  { title: "My Lectures", href: "/lectures", icon: "book-open" },
  { title: "Flashcards", href: "/flashcards", icon: "layers" },
  { title: "Quizzes", href: "/quizzes", icon: "check-square" },
  { title: "AI Tutor", href: "/tutor", icon: "message-square" },
  { title: "Revision Planner", href: "/revision", icon: "calendar-clock" },
  { title: "Learning Analytics", href: "/analytics", icon: "bar-chart-3" },
  { title: "My Memory", href: "/memory", icon: "brain" },
  { title: "Settings", href: "/settings", icon: "settings" },
];

export const marketingNavItems = [
  { title: "How it works", href: "#how-it-works" },
  { title: "Capabilities", href: "#capabilities" },
  { title: "Geniffy Memory", href: "#geniffy-memory" },
] as const;
