"use client";

import React, { useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  Award,
  BarChart3,
  BookOpen,
  ChevronLeft,
  ChevronRight,
  ClipboardCheck,
  FileSpreadsheet,
  GraduationCap,
  HelpCircle,
  LayoutDashboard,
  Layers,
  LogOut,
  Megaphone,
  Menu,
  Moon,
  Settings,
  ShieldCheck,
  Sun,
  TrendingUp,
  User,
  Users,
  X,
} from "lucide-react";
import { BrandLogo } from "@/components/layout/brand-logo";
import { useTheme } from "@/components/providers/theme-provider";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { useToast } from "@/components/ui/toast";
import { cn } from "@/lib/utils";
import type { UserProfile } from "@/types/lms";

interface NavItem {
  label: string;
  href: string;
  icon: React.ComponentType<{ className?: string }>;
}

const STUDENT_NAV: NavItem[] = [
  { label: "Dashboard", href: "/dashboard", icon: LayoutDashboard },
  { label: "My Course", href: "/courses", icon: BookOpen },
  { label: "Learning Modules", href: "/curriculum", icon: Layers },
  { label: "Assessments", href: "/assessments", icon: ClipboardCheck },
  { label: "Assignments", href: "/assignments", icon: FileSpreadsheet },
  { label: "My Grades", href: "/grades", icon: GraduationCap },
  { label: "Progress Report", href: "/progress", icon: TrendingUp },
  { label: "Certificates", href: "/certificates", icon: Award },
  { label: "Announcements", href: "/announcements", icon: Megaphone },
  { label: "Profile", href: "/profile", icon: User },
];

const TEACHER_NAV: NavItem[] = [
  { label: "Teacher Dashboard", href: "/teacher", icon: LayoutDashboard },
  { label: "Course Curriculum", href: "/curriculum", icon: Layers },
  { label: "Assessments", href: "/assessments", icon: ClipboardCheck },
  { label: "Assignments", href: "/assignments", icon: FileSpreadsheet },
  { label: "Announcements", href: "/announcements", icon: Megaphone },
  { label: "Settings", href: "/settings", icon: Settings },
  { label: "Profile", href: "/profile", icon: User },
];

const ADMIN_NAV: NavItem[] = [
  { label: "Admin Dashboard", href: "/admin", icon: ShieldCheck },
  { label: "User Management", href: "/admin/users", icon: Users },
  { label: "Course Management", href: "/admin/courses", icon: BookOpen },
  { label: "Teacher View", href: "/teacher", icon: BarChart3 },
  { label: "Announcements", href: "/announcements", icon: Megaphone },
  { label: "Certificates", href: "/certificates", icon: Award },
  { label: "Settings", href: "/settings", icon: Settings },
  { label: "Profile", href: "/profile", icon: User },
];

export function LmsShell({
  user,
  schoolName,
  children,
}: {
  user: UserProfile;
  schoolName: string;
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const { theme, toggleTheme } = useTheme();
  const { toast } = useToast();
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);

  const navItems =
    user.role === "admin"
      ? ADMIN_NAV
      : user.role === "teacher"
      ? TEACHER_NAV
      : STUDENT_NAV;

  const handleLogout = async () => {
    setLoggingOut(true);
    try {
      await fetch("/api/auth/logout", { method: "POST" });
      toast({ title: "Signed out", description: "You have safely logged out.", variant: "info" });
      router.push("/login");
      router.refresh();
    } catch {
      toast({ title: "Sign out failed", variant: "error" });
    } finally {
      setLoggingOut(false);
    }
  };

  const renderLinks = (isMobile = false) => (
    <nav className="flex-1 space-y-1 px-2 py-4" aria-label="Sidebar navigation">
      {navItems.map((item) => {
        const Icon = item.icon;
        const active =
          pathname === item.href ||
          (item.href !== "/dashboard" &&
            item.href !== "/teacher" &&
            item.href !== "/admin" &&
            pathname.startsWith(item.href + "/"));
        return (
          <Link
            key={item.href}
            href={item.href}
            onClick={() => isMobile && setMobileOpen(false)}
            title={collapsed && !isMobile ? item.label : undefined}
            className={cn(
              "flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-colors",
              active
                ? "bg-primary text-primary-foreground shadow-sm"
                : "text-muted-foreground hover:bg-muted hover:text-foreground"
            )}
          >
            <Icon className="h-4 w-4 shrink-0" />
            {(!collapsed || isMobile) && <span className="truncate">{item.label}</span>}
          </Link>
        );
      })}
    </nav>
  );

  return (
    <div className="flex min-h-screen bg-background">
      {/* Desktop collapsible sidebar */}
      <aside
        className={cn(
          "hidden md:flex md:flex-col border-r bg-card transition-all duration-200",
          collapsed ? "w-[74px]" : "w-64"
        )}
      >
        <div className="flex h-16 items-center justify-between border-b px-3">
          <Link href={user.role === "admin" ? "/admin" : user.role === "teacher" ? "/teacher" : "/dashboard"}>
            <BrandLogo compact={collapsed} />
          </Link>
          <button
            type="button"
            onClick={() => setCollapsed((prev) => !prev)}
            aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
            className="rounded-lg p-1.5 text-muted-foreground hover:bg-muted"
          >
            {collapsed ? <ChevronRight className="h-4 w-4" /> : <ChevronLeft className="h-4 w-4" />}
          </button>
        </div>

        {renderLinks(false)}

        <div className="border-t p-2 space-y-1">
          <Link
            href="/settings"
            className={cn(
              "flex items-center gap-3 rounded-xl px-3 py-2 text-sm text-muted-foreground hover:bg-muted hover:text-foreground",
              pathname === "/settings" && "bg-muted text-foreground font-medium"
            )}
          >
            <Settings className="h-4 w-4 shrink-0" />
            {!collapsed && <span>Settings</span>}
          </Link>
          <Link
            href="/support"
            className="flex items-center gap-3 rounded-xl px-3 py-2 text-sm text-muted-foreground hover:bg-muted hover:text-foreground"
          >
            <HelpCircle className="h-4 w-4 shrink-0" />
            {!collapsed && <span>Help & Support</span>}
          </Link>
          <button
            type="button"
            onClick={handleLogout}
            disabled={loggingOut}
            className="flex w-full items-center gap-3 rounded-xl px-3 py-2 text-sm font-medium text-red-600 hover:bg-red-500/10 dark:text-red-400"
          >
            <LogOut className="h-4 w-4 shrink-0" />
            {!collapsed && <span>{loggingOut ? "Signing out..." : "Logout"}</span>}
          </button>
        </div>
      </aside>

      {/* Mobile drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 flex md:hidden">
          <div
            className="fixed inset-0 bg-black/50"
            onClick={() => setMobileOpen(false)}
            aria-hidden="true"
          />
          <aside className="relative z-10 flex w-72 flex-col bg-card shadow-xl">
            <div className="flex h-16 items-center justify-between border-b px-4">
              <BrandLogo />
              <button
                type="button"
                onClick={() => setMobileOpen(false)}
                aria-label="Close navigation menu"
                className="rounded-lg p-1.5 hover:bg-muted"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            {renderLinks(true)}
            <div className="border-t p-3 space-y-1">
              <Link
                href="/settings"
                onClick={() => setMobileOpen(false)}
                className="flex items-center gap-3 rounded-xl px-3 py-2 text-sm text-muted-foreground hover:bg-muted"
              >
                <Settings className="h-4 w-4" />
                <span>Settings</span>
              </Link>
              <button
                type="button"
                onClick={handleLogout}
                className="flex w-full items-center gap-3 rounded-xl px-3 py-2 text-sm font-medium text-red-600 hover:bg-red-500/10"
              >
                <LogOut className="h-4 w-4" />
                <span>Logout</span>
              </button>
            </div>
          </aside>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between border-b bg-card/90 px-4 backdrop-blur sm:px-6">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              aria-label="Open navigation menu"
              className="rounded-lg p-2 text-muted-foreground hover:bg-muted md:hidden"
            >
              <Menu className="h-5 w-5" />
            </button>
            <div className="min-w-0">
              <p className="truncate text-sm font-semibold text-foreground">{schoolName}</p>
              <p className="truncate text-xs text-muted-foreground">
                Career Development Skills Portal
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 sm:gap-3">
            <Badge variant={user.role === "admin" ? "secondary" : user.role === "teacher" ? "warning" : "success"} className="capitalize">
              {user.role}
            </Badge>
            {user.gradeBand && user.role === "student" && (
              <Badge variant="outline" className="hidden sm:inline-flex">
                Classes {user.gradeBand}
              </Badge>
            )}
            <Button
              type="button"
              variant="ghost"
              size="icon"
              onClick={toggleTheme}
              aria-label="Toggle color theme"
            >
              {theme === "dark" ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            </Button>
            <Link
              href="/profile"
              className="flex items-center gap-2 rounded-full border bg-background px-2.5 py-1 text-xs font-medium hover:bg-muted"
            >
              <span className="flex h-6 w-6 items-center justify-center rounded-full bg-primary text-[11px] font-bold text-primary-foreground">
                {user.fullName
                  .split(" ")
                  .map((n) => n[0])
                  .join("")
                  .slice(0, 2)
                  .toUpperCase()}
              </span>
              <span className="hidden max-w-[120px] truncate sm:inline">{user.fullName}</span>
            </Link>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-8">{children}</main>
      </div>
    </div>
  );
}
