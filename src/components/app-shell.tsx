"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  LayoutDashboard,
  PlusCircle,
  CalendarClock,
  BarChart3,
  Brain,
  Settings,
  LogOut,
  Sparkles,
} from "lucide-react";
import { createClient } from "@/lib/supabase/client";

const NAV_ITEMS = [
  { href: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { href: "/lectures/new", label: "Import Lecture", icon: PlusCircle },
  { href: "/revision", label: "Revision Planner", icon: CalendarClock },
  { href: "/analytics", label: "Analytics", icon: BarChart3 },
  { href: "/memory", label: "Geniffy Memory", icon: Brain },
  { href: "/settings", label: "Settings", icon: Settings },
];

export function AppShell({
  userEmail,
  children,
}: {
  userEmail: string;
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();

  async function handleSignOut() {
    const supabase = createClient();
    await supabase.auth.signOut();
    router.push("/login");
    router.refresh();
  }

  return (
    <div className="flex min-h-screen bg-[#09090B] text-[#FAFAFA]">
      <aside className="hidden w-60 shrink-0 flex-col border-r border-[#27272A] bg-[#111114] md:flex">
        <div className="flex items-center gap-2.5 border-b border-[#27272A] px-5 py-4">
          <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#A3E635] text-[#09090B]">
            <Sparkles className="h-4 w-4" />
          </span>
          <span className="text-base font-semibold tracking-tight">LectureFlow</span>
        </div>

        <nav className="flex-1 space-y-1 p-3">
          {NAV_ITEMS.map(({ href, label, icon: Icon }) => {
            const active = pathname === href || pathname.startsWith(`${href}/`);
            return (
              <Link
                key={href}
                href={href}
                className={`flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition ${
                  active
                    ? "bg-[#18181B] text-[#A3E635]"
                    : "text-[#A1A1AA] hover:bg-[#18181B]/60 hover:text-[#FAFAFA]"
                }`}
              >
                <Icon className="h-4 w-4" />
                {label}
              </Link>
            );
          })}
        </nav>

        <div className="border-t border-[#27272A] p-3">
          <div className="mb-2 truncate px-3 text-xs text-[#A1A1AA]">{userEmail}</div>
          <button
            onClick={handleSignOut}
            className="flex w-full items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium text-[#A1A1AA] transition hover:bg-[#18181B] hover:text-[#FAFAFA]"
          >
            <LogOut className="h-4 w-4" />
            Sign out
          </button>
        </div>
      </aside>

      <div className="flex flex-1 flex-col">
        <header className="flex items-center justify-between border-b border-[#27272A] bg-[#111114]/70 px-6 py-3.5 backdrop-blur-md">
          <div className="flex items-center gap-2 text-xs font-medium text-[#A3E635]">
            <Brain className="h-3.5 w-3.5" />
            <span>Geniffy Memory Active</span>
          </div>
          <Link
            href="/lectures/new"
            className="inline-flex items-center gap-2 rounded-lg bg-[#A3E635] px-3.5 py-1.5 text-xs font-semibold text-[#09090B] transition hover:brightness-110"
          >
            <PlusCircle className="h-3.5 w-3.5" />
            Import Lecture
          </Link>
        </header>

        <main className="flex-1 p-6">{children}</main>
      </div>
    </div>
  );
}
