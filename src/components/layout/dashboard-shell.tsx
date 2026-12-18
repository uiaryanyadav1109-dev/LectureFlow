"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  BarChart3,
  BookOpen,
  Brain,
  CalendarClock,
  CheckSquare,
  LayoutDashboard,
  Layers,
  LogOut,
  Menu,
  MessageSquare,
  PlusCircle,
  Settings,
  Sparkles,
} from "lucide-react";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import { Sheet, SheetContent, SheetTrigger } from "@/components/ui/sheet";
import { dashboardNavItems, type NavItem } from "@/config/navigation";
import { createClient } from "@/lib/supabase/client";
import { cn } from "@/lib/utils/cn";

const ICON_MAP: Record<NavItem["icon"], React.ComponentType<{ className?: string }>> = {
  "layout-dashboard": LayoutDashboard,
  "book-open": BookOpen,
  layers: Layers,
  "check-square": CheckSquare,
  "message-square": MessageSquare,
  "calendar-clock": CalendarClock,
  "bar-chart-3": BarChart3,
  brain: Brain,
  settings: Settings,
};

const NAV_GROUPS: Array<{ label: string; hrefs: string[] }> = [
  {
    label: "Study Workspace",
    hrefs: ["/dashboard", "/lectures", "/flashcards", "/quizzes", "/tutor"],
  },
  {
    label: "Planning & Insights",
    hrefs: ["/revision", "/analytics", "/memory"],
  },
  {
    label: "Account",
    hrefs: ["/settings"],
  },
];

function SidebarNav({ pathname, onNavigate }: { pathname: string; onNavigate?: () => void }) {
  const itemByHref = new Map(dashboardNavItems.map((item) => [item.href, item]));

  return (
    <nav className="flex-1 space-y-5 overflow-y-auto p-3" aria-label="Dashboard Navigation">
      {NAV_GROUPS.map((group) => (
        <div key={group.label} className="space-y-1">
          <p className="px-3 pb-1 text-[11px] font-semibold uppercase tracking-wider text-[#A1A1AA]/70">
            {group.label}
          </p>
          {group.hrefs.map((href) => {
            const item = itemByHref.get(href);
            if (!item) return null;
            const Icon = ICON_MAP[item.icon];
            const isActive =
              item.href === "/dashboard"
                ? pathname === "/dashboard"
                : pathname === item.href || pathname.startsWith(`${item.href}/`);

            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={onNavigate}
                aria-current={isActive ? "page" : undefined}
                className={cn(
                  "flex min-h-10 items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors",
                  isActive
                    ? "bg-[#18181B] text-[#A3E635] ring-1 ring-[#27272A]"
                    : "text-[#A1A1AA] hover:bg-[#18181B]/60 hover:text-[#FAFAFA]"
                )}
              >
                <Icon className="h-4 w-4 shrink-0" />
                <span>{item.title}</span>
              </Link>
            );
          })}
        </div>
      ))}
    </nav>
  );
}

export interface DashboardUser {
  displayName: string;
  email: string;
  avatarUrl: string | null;
}

export function DashboardShell({
  user,
  children,
}: {
  user: DashboardUser;
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const [mobileOpen, setMobileOpen] = React.useState(false);
  const [signingOut, setSigningOut] = React.useState(false);

  const initials =
    user.displayName
      .split(" ")
      .filter(Boolean)
      .slice(0, 2)
      .map((part) => part[0]?.toUpperCase())
      .join("") || "LF";

  async function handleSignOut() {
    if (signingOut) return;
    setSigningOut(true);
    try {
      const supabase = createClient();
      await supabase.auth.signOut();
      await fetch("/api/auth/logout", { method: "POST" });
      router.push("/login");
      router.refresh();
    } finally {
      setSigningOut(false);
    }
  }

  const currentNav = dashboardNavItems.find((item) =>
    item.href === "/dashboard" ? pathname === "/dashboard" : pathname.startsWith(item.href)
  );

  const userFooter = (
    <div className="space-y-3 p-4">
      <div className="flex items-center gap-3">
        <Avatar className="h-8 w-8">
          {user.avatarUrl && <AvatarImage src={user.avatarUrl} alt={user.displayName} />}
          <AvatarFallback>{initials}</AvatarFallback>
        </Avatar>
        <div className="min-w-0 flex-1">
          <p className="truncate text-xs font-medium text-[#FAFAFA]">{user.displayName}</p>
          <p className="truncate text-[11px] text-[#A1A1AA]">{user.email}</p>
        </div>
      </div>
      <Button
        variant="ghost"
        size="sm"
        onClick={handleSignOut}
        disabled={signingOut}
        className="w-full justify-start text-[#A1A1AA] hover:text-[#FAFAFA]"
      >
        <LogOut className="h-4 w-4" />
        {signingOut ? "Signing out..." : "Sign out"}
      </Button>
    </div>
  );

  return (
    <div className="flex min-h-screen bg-[#09090B] text-[#FAFAFA]">
      <a
        href="#main-workspace"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-lg focus:bg-[#A3E635] focus:px-4 focus:py-2 focus:text-sm focus:font-semibold focus:text-[#09090B]"
      >
        Skip to main content
      </a>

      {/* Desktop Sidebar */}
      <aside className="hidden w-64 shrink-0 flex-col border-r border-[#27272A] bg-[#111114] lg:flex">
        <div className="flex h-16 items-center gap-2.5 px-5">
          <Link href="/" className="flex items-center gap-2.5">
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#A3E635] text-[#09090B]">
              <Sparkles className="h-4 w-4" />
            </span>
            <span className="text-base font-semibold tracking-tight">LectureFlow</span>
          </Link>
        </div>
        <Separator />
        <SidebarNav pathname={pathname} />
        <Separator />
        {userFooter}
      </aside>

      {/* Main Content Area */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between border-b border-[#27272A] bg-[#111114]/85 px-4 backdrop-blur-md sm:px-6">
          <div className="flex items-center gap-3">
            <Sheet open={mobileOpen} onOpenChange={setMobileOpen}>
              <SheetTrigger asChild>
                <Button
                  variant="ghost"
                  size="icon"
                  className="lg:hidden"
                  aria-label="Toggle navigation"
                >
                  <Menu className="h-5 w-5" />
                </Button>
              </SheetTrigger>
              <SheetContent side="left" className="flex flex-col p-0">
                <div className="flex h-16 items-center gap-2.5 px-5">
                  <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#A3E635] text-[#09090B]">
                    <Sparkles className="h-4 w-4" />
                  </span>
                  <span className="text-base font-semibold">LectureFlow</span>
                </div>
                <Separator />
                <SidebarNav pathname={pathname} onNavigate={() => setMobileOpen(false)} />
                <Separator />
                {userFooter}
              </SheetContent>
            </Sheet>

            <div className="flex items-center gap-2 text-sm">
              <span className="hidden text-[#A1A1AA] sm:inline">Workspace</span>
              <span className="hidden text-[#27272A] sm:inline">/</span>
              <span className="font-medium text-[#FAFAFA]">{currentNav?.title ?? "Overview"}</span>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <Badge variant="accent" className="hidden sm:inline-flex">
              Authenticated
            </Badge>
            <Button size="sm" asChild>
              <Link href="/lectures/new">
                <PlusCircle className="h-4 w-4" />
                <span className="hidden sm:inline">Import Lecture</span>
                <span className="sm:hidden">Import</span>
              </Link>
            </Button>
          </div>
        </header>

        <main id="main-workspace" className="flex-1 p-4 sm:p-6 lg:p-8">
          {children}
        </main>
      </div>
    </div>
  );
}
