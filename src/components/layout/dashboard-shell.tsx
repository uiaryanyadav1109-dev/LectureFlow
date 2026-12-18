"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  BarChart3,
  BookOpen,
  Brain,
  CalendarClock,
  CheckSquare,
  LayoutDashboard,
  Layers,
  Menu,
  MessageSquare,
  PlusCircle,
  Settings,
  Sparkles,
} from "lucide-react";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import { Sheet, SheetContent, SheetTrigger } from "@/components/ui/sheet";
import { dashboardNavItems, type NavItem } from "@/config/navigation";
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

function SidebarNav({
  pathname,
  onNavigate,
}: {
  pathname: string;
  onNavigate?: () => void;
}) {
  return (
    <nav className="flex-1 space-y-1 p-3" aria-label="Dashboard Navigation">
      {dashboardNavItems.map((item) => {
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
            className={cn(
              "flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors",
              isActive
                ? "bg-[#18181B] text-[#A3E635]"
                : "text-[#A1A1AA] hover:bg-[#18181B]/60 hover:text-[#FAFAFA]"
            )}
          >
            <Icon className="h-4 w-4 shrink-0" />
            <span>{item.title}</span>
          </Link>
        );
      })}
    </nav>
  );
}

export function DashboardShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const [mobileOpen, setMobileOpen] = React.useState(false);

  const currentNav = dashboardNavItems.find((item) =>
    item.href === "/dashboard" ? pathname === "/dashboard" : pathname.startsWith(item.href)
  );

  return (
    <div className="flex min-h-screen bg-[#09090B] text-[#FAFAFA]">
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
        <div className="flex items-center gap-3 p-4">
          <Avatar className="h-8 w-8">
            <AvatarFallback>LF</AvatarFallback>
          </Avatar>
          <div className="min-w-0 flex-1">
            <p className="truncate text-xs font-medium text-[#FAFAFA]">Learner Workspace</p>
            <p className="truncate text-[11px] text-[#A1A1AA]">Auth pending Phase 3+</p>
          </div>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between border-b border-[#27272A] bg-[#111114]/80 px-4 backdrop-blur-md sm:px-6">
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
              <SheetContent side="left" className="p-0">
                <div className="flex h-16 items-center gap-2.5 px-5">
                  <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#A3E635] text-[#09090B]">
                    <Sparkles className="h-4 w-4" />
                  </span>
                  <span className="text-base font-semibold">LectureFlow</span>
                </div>
                <Separator />
                <SidebarNav pathname={pathname} onNavigate={() => setMobileOpen(false)} />
              </SheetContent>
            </Sheet>

            <div className="flex items-center gap-2 text-sm">
              <span className="text-[#A1A1AA]">Workspace</span>
              <span className="text-[#27272A]">/</span>
              <span className="font-medium text-[#FAFAFA]">
                {currentNav?.title ?? "Overview"}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <Badge variant="outline" className="hidden sm:inline-flex">
              Foundation Mode
            </Badge>
            <Button size="sm" asChild>
              <Link href="/lectures">
                <PlusCircle className="h-4 w-4" />
                Import Lecture
              </Link>
            </Button>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-8">{children}</main>
      </div>
    </div>
  );
}
