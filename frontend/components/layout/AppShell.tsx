"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useQueryClient } from "@tanstack/react-query";
import {
  BookOpenCheck,
  CalendarCheck,
  LayoutDashboard,
  Layers,
  LogOut,
  Megaphone,
  Menu,
  Users,
  X,
  LucideIcon,
} from "lucide-react";
import { api } from "@/lib/api";
import { cn } from "@/lib/utils";
import { Role, User } from "@/lib/types";
import { useAppDispatch } from "@/store/hooks";
import { clearUser } from "@/store/authSlice";
import { Logo } from "./Logo";
import { NotificationBell } from "./NotificationBell";

interface NavItem {
  href: string;
  label: string;
  icon: LucideIcon;
}

// What each role sees in the menu
function getNav(role: Role): NavItem[] {
  const dashboard = { href: "/dashboard", label: "Home", icon: LayoutDashboard };
  const attendance = { href: "/attendance", label: "Attendance", icon: CalendarCheck };
  const homework = { href: "/homework", label: "Homework", icon: BookOpenCheck };
  const notices = { href: "/notices", label: "Notices", icon: Megaphone };

  if (role === "TEACHER") {
    return [
      dashboard,
      { href: "/students", label: "Students", icon: Users },
      { href: "/batches", label: "Batches", icon: Layers },
      attendance,
      homework,
      notices,
    ];
  }
  return [dashboard, attendance, homework, notices];
}

export function AppShell({ user, children }: { user: User; children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const dispatch = useAppDispatch();
  const queryClient = useQueryClient();
  const [menuOpen, setMenuOpen] = useState(false);

  const nav = getNav(user.role);

  async function handleLogout() {
    await api.post("/auth/logout");
    dispatch(clearUser());
    queryClient.clear();
    router.push("/login");
  }

  const links = (
    <nav className="flex flex-col gap-1">
      {nav.map((item) => {
        const active = pathname === item.href || pathname.startsWith(item.href + "/");
        return (
          <Link
            key={item.href}
            href={item.href}
            onClick={() => setMenuOpen(false)}
            className={cn(
              "flex items-center gap-3 rounded-md px-3 py-2.5 text-sm font-medium",
              active ? "bg-secondary text-secondary-foreground shadow-[inset_3px_0_0_hsl(var(--highlight))]" : "text-muted-foreground hover:bg-muted hover:text-foreground"
            )}
          >
            <item.icon className="h-4 w-4" />
            {item.label}
          </Link>
        );
      })}
    </nav>
  );

  const profile = (
    <div className="border-t pt-4">
      <p className="truncate text-sm font-medium">{user.name}</p>
      <p className="truncate text-xs text-muted-foreground">
        {user.role === "TEACHER" ? user.tuitionName : user.role === "STUDENT" ? "Student" : "Parent"}
      </p>
      <button onClick={handleLogout} className="mt-3 flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground">
        <LogOut className="h-4 w-4" />
        Log out
      </button>
    </div>
  );

  return (
    <div className="min-h-screen lg:flex">
      {/* Desktop sidebar */}
      <aside className="hidden w-60 shrink-0 flex-col justify-between border-r bg-card p-4 lg:flex">
        <div className="space-y-6">
          <Logo href="/dashboard" />
          {links}
        </div>
        {profile}
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        {/* Top bar */}
        <header className="sticky top-0 z-20 flex h-16 items-center justify-between border-b bg-background/95 px-4 backdrop-blur lg:justify-end lg:px-8">
          <button
            aria-label="Open menu"
            className="flex h-10 w-10 items-center justify-center rounded-md border bg-card lg:hidden"
            onClick={() => setMenuOpen(true)}
          >
            <Menu className="h-5 w-5" />
          </button>
          <NotificationBell />
        </header>

        <main className="mx-auto w-full max-w-5xl flex-1 px-4 py-6 lg:px-8 lg:py-8">{children}</main>
      </div>

      {/* Mobile drawer */}
      {menuOpen && (
        <div className="fixed inset-0 z-40 lg:hidden">
          <div className="absolute inset-0 bg-foreground/40" onClick={() => setMenuOpen(false)} />
          <div className="absolute left-0 top-0 flex h-full w-72 flex-col justify-between bg-card p-4">
            <div className="space-y-6">
              <div className="flex items-center justify-between">
                <Logo href="/dashboard" />
                <button aria-label="Close menu" onClick={() => setMenuOpen(false)}>
                  <X className="h-5 w-5" />
                </button>
              </div>
              {links}
            </div>
            {profile}
          </div>
        </div>
      )}
    </div>
  );
}
